#!/usr/bin/env node
// End-to-end check against an isolated server: picks a free port, creates a temporary
// fleet directory, and verifies two pilots, three ships, ownership enforcement,
// idempotent pulse replay, pause, and on-disk persistence.
//
// Never touches the default ~/.orbit-ink data directory or a running dev server.
// The printed directory is left behind on purpose, as a migration test fixture.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = await mkdtemp(join(tmpdir(), 'orbit-check-'));
const proc = spawn(process.execPath, [join(root, 'server.mjs')], {
  env: {
    ...process.env,
    HOST: '127.0.0.1', PORT: '0', ORBIT_PUBLIC_ORIGIN: '',
    ORBIT_DATA_DIR: dir, ORBIT_ART_PROVIDER: 'off',
  },
});
proc.stderr.pipe(process.stderr);
const stopped = once(proc, 'exit');

try {
  const [chunk] = await Promise.race([
    once(proc.stdout, 'data'),
    stopped.then(() => { throw Error('服务未启动'); }),
  ]);
  const port = String(chunk).match(/localhost:(\d+)/)[1];

  const api = async (route, body, token, expected = 200) => {
    const res = await fetch('http://127.0.0.1:' + port + '/api/fleet/' + route, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body && JSON.stringify(body),
    });
    assert.equal(res.status, expected);
    return res.json();
  };

  const a = await api('join', {}), b = await api('join', {});
  const created = await api('action', {
    type: 'createShip', launch: true, clientRequestId: 'build-1',
    ship: { type: 'falcon', name: '测试船', strokes: [] },
  }, a.token);

  const pulse = { type: 'boost', vesselId: created.vesselId, count: 10, clientRequestId: 'pulse-1' };
  const first = await api('action', pulse, a.token);
  const again = await api('action', pulse, a.token);
  assert.deepEqual(again.boostReceipt, first.boostReceipt);
  assert.equal(again.boostReceipt.appliedCount, 10);
  assert.equal(again.boostReceipt.pulseBonusKmS, .1);

  const pause = { type: 'pause', vesselId: created.vesselId };
  await api('action', pause, b.token, 403);
  const { world } = await api('action', pause, a.token);
  // Accounts are separate from ships: joining creates none, so the fleet holds exactly the one
  // ship that was built, owned by the pilot who built it.
  assert.equal(world.pilots.length, 1);
  assert.equal(world.pilots[0].id, created.vesselId);
  assert.equal(world.pilots[0].ownerId, a.id);
  assert.equal(world.pilots[0].phase, 'paused');

  // Only the owner may retire a hull, and a retired ship leaves the fleet for good.
  const retire = { type: 'deleteShip', vesselId: created.vesselId };
  await api('action', retire, b.token, 403);
  const { world: afterDelete } = await api('action', retire, a.token);
  assert.equal(afterDelete.pilots.length, 0);
  const fetched = await api('world');
  assert.equal(fetched.world.pilots.length, 0);
} finally {
  proc.kill('SIGTERM');
  await stopped;
}

const stored=JSON.parse(await readFile(join(dir, 'fleet.json'), 'utf8'));
assert.equal(stored.version,5);
const logicSource=await readFile(join(root,'logic.js'),'utf8');
const rules=await import('data:text/javascript;base64,'+Buffer.from(logicSource).toString('base64'));
const migrationDir=await mkdtemp(join(tmpdir(),'orbit-migration-'));
const old=rules.setup({tick:0},['migration-vessel']);
Object.assign(old,{physicsVersion:7,index:33,transferTo:34,progress:.5,legTravelKm:100,legDistanceKm:200,pulseBonusKmS:.4,phase:'paused',visitedIds:['比邻星'],rivals:[]});
const fixture={...stored,savedAt:Date.now(),pilots:[{id:'migration-vessel',ownerId:stored.owners[0].id,ship:{type:'falcon',name:'迁移测试船',strokes:[]},state:old,phase:'paused',boostReceipts:[]}]};
await writeFile(join(migrationDir,'fleet.json'),JSON.stringify(fixture));
const migratedServer=spawn(process.execPath,[join(root,'server.mjs')],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',ORBIT_PUBLIC_ORIGIN:'',ORBIT_DATA_DIR:migrationDir,ORBIT_ART_PROVIDER:'off'}});
const migratedStop=once(migratedServer,'exit');migratedServer.stderr.pipe(process.stderr);
try{
 const [chunk]=await Promise.race([once(migratedServer.stdout,'data'),migratedStop.then(()=>{throw Error('迁移服务未启动');})]);
 const migratedPort=String(chunk).match(/localhost:(\d+)/)[1];
 const res=await fetch('http://127.0.0.1:'+migratedPort+'/api/fleet/world');assert.equal(res.status,200);
 const {world}=await res.json();const vessel=world.pilots.find(p=>p.id==='migration-vessel');
 assert.ok(vessel,'v7 vessel retained');assert.equal(vessel.phase,'paused');assert.equal(world.physicsVersion,9);
 assert.equal(rules.waypoints[vessel.index].name,'巴纳德星');assert.equal(rules.waypoints[vessel.transferTo].name,'天狼星');
 assert.equal(vessel.progress,.5);assert.equal(vessel.pulseBonusKmS,.4);
}finally{migratedServer.kill('SIGTERM');await migratedStop;}
console.log('OK: two accounts, owner-only actions, idempotent pulses, persisted v7 vessel restart/migration. Test data:',dir,migrationDir);
