// ============================================================================
// Zentrale Modell-Fabrik für den 3D-Mini-Hof (Baustein 3D-2)
// ============================================================================
import { CONTENT, footprintOf, type MapObject } from '../../core';
import type { WorldTextures } from '../world/textures';
import { createBakeryModel } from './bakery';
import { createChaletModel } from './chalet';
import { createChickenPenModel, type ChickenPenHandle } from './chickenPen3d';
import { createField3DModel, type Field3DHandle } from './field3d';
import { createObstacle3DModel } from './obstacles3d';
import {
  createChristmasTreeModel,
  createDailyChestModel,
  createFarmStandModel,
  createLanternModel,
  createMailboxModel,
  createSleighModel,
  createSnowmanModel,
  createWishlistBoardModel
} from './props3d';
import type { AnimatedModelHandle, SharedMaterials } from './types';

export type ObjectModelHandle = AnimatedModelHandle | Field3DHandle | ChickenPenHandle;

export function createModelForObject(
  obj: MapObject,
  mats: SharedMaterials,
  tex: WorldTextures
): ObjectModelHandle {
  if (obj.kind === 'field') return createField3DModel(mats);
  if (obj.type === 'chicken_pen') return createChickenPenModel(obj.id, mats, tex);

  switch (obj.type) {
    case 'chalet':
      return createChaletModel(mats);
    case 'bakery':
      return createBakeryModel(mats);
    case 'christmasTree':
      return createChristmasTreeModel(mats);
    case 'wishlistBoard':
      return createWishlistBoardModel(mats);
    case 'farmStand':
      return createFarmStandModel(mats);
    case 'sleigh':
      return createSleighModel(mats);
    case 'mailbox':
      return createMailboxModel(mats);
    case 'dailyChest':
      return createDailyChestModel(mats);
    case 'lantern':
      return createLanternModel(mats);
    case 'snowman':
      return createSnowmanModel(mats);
    default: {
      const sz = CONTENT.sizes[obj.type];
      const fp = sz ? footprintOf(obj) : { w: 1, h: 1 };
      return createObstacle3DModel(obj.type, obj.id, fp.w, fp.h, mats);
    }
  }
}
