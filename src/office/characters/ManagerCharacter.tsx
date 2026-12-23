import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { AgentSnapshot } from '../../../shared/protocol.ts';
import { useOfficeStore } from '../../state/store.ts';
import { DOOR } from '../layout.ts';
import { getNavGrid } from '../nav/index.ts';
import { findPath } from '../nav/astar.ts';
import { Character } from './Character.tsx';
import { AgentSim } from './crowd.ts';

const MANAGER_KEY = 'office-manager';
const MEETING_SPOT = { x: -9.6, z: -7.25 };

export function ManagerCharacter() {
  const name = useOfficeStore((s) => s.managerName);
  const sim = useMemo(() => {
    const data = {
      key: MANAGER_KEY,
      provider: 'claude-code' as const,
      kind: 'main' as const,
      sessionId: MANAGER_KEY,
      shortId: 'manager',
      name: name ?? 'Gerente',
      role: 'gerente',
      color: '#F3C969',
      deskIndex: -1,
      state: 'working' as const,
      stateSince: Date.now(),
      stateReason: 'manager.arrival',
      projectName: 'Agent Office',
      createdAt: Date.now(),
      lastEventAt: Date.now(),
      toolCount: 0,
      errorCount: 0,
      recent: [],
      simulated: false,
    } satisfies AgentSnapshot;
    const next = new AgentSim(data);
    next.x = DOOR.outside.x;
    next.z = DOOR.outside.z;
    next.fade = 1;
    next.appear = 1;
    next.phase = 'walking';
    next.activity = 'type';
    return next;
  }, []);
  const elapsed = useRef(0);
  const propRoot = useRef<THREE.Group>(null);
  const [seated, setSeated] = useState(false);
  const path = useMemo(() => findPath(getNavGrid(), DOOR.outside, MEETING_SPOT)?.points ?? [MEETING_SPOT], []);

  useEffect(() => {
    sim.data = { ...sim.data, name: name ?? 'Gerente' };
  }, [name, sim]);

  useFrame((_, delta) => {
    if (propRoot.current) propRoot.current.position.set(sim.x, 0, sim.z);
    sim.walkPhase += delta * 9;
    sim.activityTime += delta;
    elapsed.current = Math.min(1, elapsed.current + delta / 5);
    const scaled = elapsed.current * Math.max(0, path.length - 1);
    const index = Math.min(path.length - 2, Math.floor(scaled));
    const segment = Math.min(1, scaled - index);
    const from = path[index] ?? DOOR.outside;
    const to = path[index + 1] ?? MEETING_SPOT;
    sim.x = from.x + (to.x - from.x) * segment;
    sim.z = from.z + (to.z - from.z) * segment;
    sim.yaw = Math.atan2(to.x - from.x, to.z - from.z);
    sim.walk = elapsed.current < 1 ? 1 : 0;
    if (elapsed.current >= 1) {
      sim.phase = 'idle';
      sim.activity = 'type';
      sim.sit = 1;
      sim.yaw = 0;
      if (!seated) setSeated(true);
    }
  });

  if (!name) return null;
  return (
    <>
      <Character sim={sim} agent={sim.data} showLabels={false} shadows />
      <group ref={propRoot} position={[sim.x, 0, sim.z]}>
        {seated && (
          <>
            {/* The manager takes the laptop out only after sitting at the table. */}
            <AnimatedLaptop />
          </>
        )}
      </group>
    </>
  );
}

function AnimatedLaptop() {
  const code = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!code.current) return;
    code.current.position.y = 1.02 + Math.sin(performance.now() * 0.002) * 0.012;
    code.current.children.forEach((line, index) => {
      line.position.x = -0.16 + ((index * 0.13 + performance.now() * 0.00008) % 0.42);
    });
  });
  return (
    <group>
      <mesh position={[0, 0.82, 1.05]}>
        <boxGeometry args={[0.62, 0.035, 0.42]} />
        <meshStandardMaterial color="#a9b0ad" roughness={0.35} />
      </mesh>
      <group position={[0, 0.85, 0.98]}>
        {[-0.16, -0.08, 0, 0.08, 0.16].map((x) => (
          <mesh key={x} position={[x, 0.025, 0]}>
            <boxGeometry args={[0.055, 0.012, 0.13]} />
            <meshStandardMaterial color="#e8eee9" roughness={0.45} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.98, 1.18]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.56, 0.3, 0.025]} />
        <meshStandardMaterial color="#26302d" roughness={0.25} emissive="#31564e" emissiveIntensity={0.35} />
      </mesh>
      <group ref={code} position={[0, 1.02, 1.155]}>
        {['#77dd77', '#6fc5ff', '#f3c969', '#ff8ab3', '#77dd77'].map((color, index) => (
          <mesh key={index} position={[-0.16 + index * 0.1, 0, 0]}>
            <boxGeometry args={[0.08 + (index % 2) * 0.035, 0.012, 0.012]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
