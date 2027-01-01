/* Words, order and parts for detail 03. Line weights and colours are shared: see detail-style.js. */
(window.DETAIL_CONTENT ||= {})['detail-03'] = {
  name: 'Subterranean bath',
  title: 'Detail 03, subterranean bath, exploded by scroll',

  /* `travel` is how far a group moves, in feet. `fan` opens a build-up layer by layer.
     Layers E1, K1, K5 to K8 and K12 are split by position: p = above the roof, h = hill, w = retaining wall, s = shaft, c = court, f = footing. */
  groups: {
    soil: { codes: ['E1p'], travel: [0, 0, 34] },
    foam: { codes: ['K9'], travel: [0, 0, 17] },
    lid:  { codes: ['K2', 'K3', 'K12c', 'K5', 'K6', 'K7', 'K5s', 'K7s'], travel: [0, 0, 20],
            fan: { K5: [0, 0, 2], K6: [0, 0, 4.5], K7: [0, 0, 7] } },
    hill: { codes: ['E1h', 'K5w', 'K6w', 'K7w', 'K8w'], travel: [4, 0, 0],
            fan: { K6w: [4, 0, 0], K7w: [8, 0, 0], K8w: [12, 0, 0], E1h: [20, 0, 0] } }
  },

  steps: [
    { name: 'Assembled', title: 'A bath under the hill.',
      text: 'The room sits below the slope. A court cuts down through the soil and brings light to the water. Scroll to take it apart.',
      move: {}, frame: '*', focus: '*', labels: [] },

    { name: 'Overburden', title: 'A lighter hill.',
      text: 'Planting soil follows the slope. Below it, geofoam blocks fill the volume and keep the weight off the roof slab.',
      move: { soil: 1, foam: 1, lidFan: 1 }, frame: ['E1p', 'K9', 'K5', 'K6', 'K7'], focus: ['E1p', 'K9', 'K5', 'K6', 'K7'],
      labels: ['soil', 'foam', 'mat', 'roofXps', 'roofMembrane'] },

    { name: 'Court', title: 'Concrete holds the opening.',
      text: 'The court wall retains the soil around the cut. Stepped counterforts brace it and pass the load to the roof slab.',
      move: { soil: 1, foam: 1, lidFan: 0 }, frame: ['K2', 'K3', 'K12c'], focus: ['K2', 'K3', 'K12c'],
      labels: ['courtTile', 'shaft', 'counterfort', 'roofSlab', 'upstand'] },

    { name: 'Earth side', title: 'Kept dry from outside.',
      text: 'Membrane, insulation, drainage board and gravel stand between the retaining wall and the hill.',
      move: { soil: 1, foam: 1, hill: 1, hillFan: 1 }, frame: ['K1', 'K1f', 'K5w', 'K6w', 'K7w', 'K8w', 'E1h'],
      focus: ['K1', 'K1f', 'K5w', 'K6w', 'K7w', 'K8w', 'E1h'],
      labels: ['retaining', 'wallMembrane', 'wallXps', 'board', 'chimney', 'hill', 'strip'] },

    { name: 'Bath', title: 'Water at the centre.',
      text: 'A raised basin with a built-in seat holds the water. A slot drain runs around its plinth, and tile covers every surface you touch.',
      move: { soil: 1, foam: 1, hill: 1, hillFan: 1, lid: 1 }, frame: ['K4', 'K11', 'K12', 'K13', 'K10', 'K8'],
      focus: ['K4', 'K11', 'K12', 'K13', 'K10', 'K8'],
      labels: ['roomTile', 'water', 'rim', 'grate', 'floorTile', 'basin', 'floorSlab'] },

    { name: 'All parts', title: 'Every part, in order.',
      text: 'Drag to turn the model. Select any part to see what it is.',
      move: { soil: 1.35, foam: 1.35, hill: 1, hillFan: 1, lid: .8, lidFan: .4 }, frame: '*', focus: '*', labels: [] }
  ],

  labels: {
    soil:         { part: ['E1p', ''], at: [.7, .5] },
    foam:         { part: ['K9', ''], at: [.8, .5] },
    mat:          { part: ['K7', ''], at: [.9, .7] },
    roofXps:      { part: ['K6', ''], at: [.9, .8] },
    roofMembrane: { part: ['K5', ''], at: [.9, .9] },
    courtTile:    { part: ['K12c', ''], at: [.5, .55] },
    shaft:        { part: ['K3', 'court shaft'], at: [.8, .4] },
    counterfort:  { part: ['K3', 'counterfort'], at: [.8, .6] },
    roofSlab:     { part: ['K2', 'roof slab'], at: [.8, .8] },
    upstand:      { part: ['K2', 'perimeter'], at: [.9, .7] },
    retaining:    { part: ['K1', 'retaining'], at: [.6, .5] },
    wallMembrane: { part: ['K5w', ''], at: [.8, .3] },
    wallXps:      { part: ['K6w', ''], at: [.8, .4] },
    board:        { part: ['K7w', ''], at: [.8, .5] },
    chimney:      { part: ['K8w', 'drain gravel'], at: [.8, .6] },
    hill:         { part: ['E1h', ''], at: [.8, .5] },
    strip:        { part: ['K1f', ''], at: [.9, .9] },
    roomTile:     { part: ['K12', 'tile - room walls'], at: [.8, .3] },
    water:        { part: ['K11', 'hot spring water 58'], at: [.6, .5] },
    rim:          { part: ['K12', 'tile - plinth rim'], at: [.8, .6] },
    grate:        { part: ['K13', 'slot grate'], at: [.8, .7] },
    floorTile:    { part: ['K12', 'tile - room floor'], at: [.8, .7] },
    basin:        { part: ['K4', 'hammam basin wall'], at: [.5, .9] },
    floorSlab:    { part: ['K4', 'room floor'], at: [.8, .9] }
  },

  /* First match wins: [layer code, start of object name, label, specification, material] */
  parts: [
    ['E1p', '', 'Planting soil', '3 ft minimum', 'earth'],
    ['E1h', '', 'Backfill and hill', 'To grade', 'earth'],
    ['E1', '', 'Compacted fill and native soil', 'Under the bath', 'earth'],
    ['K1', 'wall beyond', 'Passage wall', 'Concrete, cast in place', 'concrete'],
    ['K1', '', 'Retaining wall', 'Concrete, cast in place', 'concrete'],
    ['K1f', '', 'Continuous footing', 'Concrete, 1 ft 6 in', 'concrete'],
    ['K10', '', 'Mud slab', '3 in', 'concrete'],
    ['K11', '', 'Hot spring water', 'Level +58.30 ft', 'water'],
    ['K12c', '', 'Court tile', '⅜ in, on a mortar bed', 'tile'],
    ['K12', 'tile - room walls', 'Wall tile', '⅜ in, on a mortar bed', 'tile'],
    ['K12', 'tile - room floor', 'Floor tile', '⅜ in, falls to the drain', 'tile'],
    ['K12', 'tile - plinth rim', 'Sitting edge', 'Tile, ⅜ in', 'tile'],
    ['K12', '', 'Tile', '⅜ in, on a mortar bed', 'tile'],
    ['K13', 'slot grate', 'Slot drain', 'Stainless, around the plinth', 'steel'],
    ['K13', 'trench', 'Trench channel', 'Stainless, 4 in clear', 'steel'],
    ['K13', '', 'Wall slot drain', 'Stainless', 'steel'],
    ['K2', 'perimeter', 'Upstand', 'Concrete, 2 × 2 ft', 'concrete'],
    ['K2', '', 'Roof slab', 'Concrete, 24 in', 'concrete'],
    ['K3', 'counterfort', 'Counterfort', 'Concrete, 12 in at 10 ft', 'concrete'],
    ['K3', 'downstand', 'Downstand', 'Concrete, 4 in', 'concrete'],
    ['K3', '', 'Court wall', 'Concrete, 2 ft', 'concrete'],
    ['K4', 'hammam basin wall', 'Basin wall', 'Concrete, 12 in', 'concrete'],
    ['K4', 'hammam basin slab', 'Basin slab', 'Concrete, 12 in', 'concrete'],
    ['K4', 'seat', 'Built-in seat', 'Concrete', 'concrete'],
    ['K4', '', 'Floor slab', 'Concrete, 5 in', 'concrete'],
    ['K5', '', 'Waterproofing membrane', 'On the roof slab', 'membrane'],
    ['K5w', '', 'Waterproofing membrane', 'Earth side', 'membrane'],
    ['K5s', '', 'Waterproofing membrane', 'On the court wall', 'membrane'],
    ['K6', '', 'XPS insulation', '4 in, above the roof', 'polyiso'],
    ['K6w', '', 'XPS insulation', '3 in, at the wall', 'polyiso'],
    ['K7', '', 'Drainage mat', 'Above the insulation', 'board'],
    ['K7w', '', 'Drainage board', 'With protection layer', 'board'],
    ['K7s', '', 'Drainage board', 'On the court wall', 'board'],
    ['K8', 'drain gravel', 'Drainage gravel', '6 in, under the basin', 'gravel'],
    ['K8', '', 'Capillary gravel', '4 in, under the slab', 'gravel'],
    ['K8w', 'perforated', 'Footing drain', '4 in, perforated', 'membrane'],
    ['K8w', '', 'Drainage gravel', '12 in, behind the wall', 'gravel'],
    ['K9', '', 'EPS geofoam', 'Lightweight fill', 'geofoam']
  ]
};
