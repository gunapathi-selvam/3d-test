'use client';

import { Physics } from '@react-three/cannon';
import Ground from './Ground';
import Grass from './Grass';
import Scenery from './Scenery';
import Vehicle from './Vehicle';
import Section from './Section';
import Environment from './Environment';
import CameraRig from './CameraRig';
import { SECTIONS } from '@/lib/sections';

export default function Scene({ carState, isNight, onEnter, onLeave }) {
  return (
    <>
      <Environment isNight={isNight} carState={carState} />
      <CameraRig carState={carState} />

      {/* Grass is purely visual — outside the physics world. */}
      <Grass isNight={isNight} />

      <Physics
        gravity={[0, -20, 0]}
        broadphase="SAP"
        allowSleep
        defaultContactMaterial={{ friction: 0.3 }}
      >
        <Ground />
        <Scenery />
        <Vehicle carState={carState} />
        {SECTIONS.map((s) => (
          <Section
            key={s.id}
            data={s}
            carState={carState}
            isNight={isNight}
            onEnter={onEnter}
            onLeave={onLeave}
          />
        ))}
      </Physics>
    </>
  );
}
