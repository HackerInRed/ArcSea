import vehicleSprite from './sprites/vehicle.svg';
import fuelSprite from './sprites/fuel-can.svg';
import coinSprite from './sprites/coin.svg';
import { coinSoundSrc, fuelSoundSrc, createAudioFromSource } from './sounds/palette.js';

export const spriteManifest = {
  vehicle: vehicleSprite,
  fuelPickup: fuelSprite,
  coinPickup: coinSprite
};

export const soundManifest = {
  coin: () => createAudioFromSource(coinSoundSrc),
  fuel: () => createAudioFromSource(fuelSoundSrc)
};
