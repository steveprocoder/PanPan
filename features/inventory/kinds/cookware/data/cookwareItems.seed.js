/* Helper, not on class diagram · seed rows for cookwareItems: the 12 Cookware icons, with the 8 the prototype starts owning */

// cookwareName is the icon name (PanPan.Emoji). Owned at the start: oven, hob, microwave, kettle, toaster, frying pan, saucepan, baking tray.
export default [
  { cookwareId: 'cw-oven', cookwareName: 'oven', owned: true, custom: false },
  { cookwareId: 'cw-hob', cookwareName: 'hob', owned: true, custom: false },
  { cookwareId: 'cw-microwave', cookwareName: 'microwave', owned: true, custom: false },
  { cookwareId: 'cw-air-fryer', cookwareName: 'air fryer', owned: false, custom: false },
  { cookwareId: 'cw-toaster', cookwareName: 'toaster', owned: true, custom: false },
  { cookwareId: 'cw-kettle', cookwareName: 'kettle', owned: true, custom: false },
  { cookwareId: 'cw-blender', cookwareName: 'blender', owned: false, custom: false },
  { cookwareId: 'cw-slow-cooker', cookwareName: 'slow cooker', owned: false, custom: false },
  { cookwareId: 'cw-rice-cooker', cookwareName: 'rice cooker', owned: false, custom: false },
  { cookwareId: 'cw-frying-pan', cookwareName: 'frying pan', owned: true, custom: false },
  { cookwareId: 'cw-saucepan', cookwareName: 'saucepan', owned: true, custom: false },
  { cookwareId: 'cw-baking-tray', cookwareName: 'baking tray', owned: true, custom: false },
];
