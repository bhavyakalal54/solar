// The one simulation and camera director shared by the scene and its helpers.
import { CameraDirector } from './cameraDirector.js';
import { Simulation } from './engine.js';

export const simulation = new Simulation();
export const director = new CameraDirector(simulation);
