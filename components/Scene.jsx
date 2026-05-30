'use client';

import { Physics } from '@react-three/cannon';
import Ground from './Ground';
import Grass from './Grass';
import Birds from './Birds';
import Clouds from './Clouds';
import Scenery from './Scenery';
import Animals from './Animals';
import Buses from './Buses';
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

      {/* Grass, birds and clouds are purely visual — outside the physics world. */}
      <Grass isNight={isNight} />
      <Birds isNight={isNight} />
      <Clouds />

      <Physics
        gravity={[0, -20, 0]}
        broadphase="SAP"
        allowSleep
        defaultContactMaterial={{ friction: 0.3 }}
      >
        <Ground />
        <Scenery isNight={isNight} />
        <Animals />
        <Buses />
        <Vehicle carState={carState} isNight={isNight} />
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
