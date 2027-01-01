/* Shared by all three details: line weights and material tones. Edit here to change every diagram at once. */
window.DETAIL_STYLE = {
  /* 'line' = drawn like a plate, 'material' = coloured by material. Add ?style=material to the address to compare. */
  style: 'line',
  line: {
    outline: 1.1, outlineFade: .1,                // outer contour of the part in focus: pixels, and how far it softens into the paper
    inner: .7,                                    // every other line
    innerFade: .52, fineFade: .62, restFade: .8,  // 0 = ink, 1 = paper: lines inside the focus, small hardware, everything else
    night: { innerFade: .66, fineFade: .8, restFade: .95 },  // the same three in night mode, where pale lines read stronger
    fine: ['steel', 'metalLight', 'grout', 'brick', 'scale'],
    tone: { membrane: .1, sheet: .03, ceramic: .05, wool: .03, polyiso: .02, concrete: .05, metal: .03, earth: .06, water: .07, geofoam: .01, gravel: .04, brick: .1 } // light grey wash
  },
  materials: {
    glulam: '#C79A66', lumber: '#D8BC90', plywood: '#E0CBA3',
    stone: '#ADA494', stoneLight: '#CFC7B8', concrete: '#A9A7A2', grout: '#C9C5BC', gravel: '#9A9284',
    steel: '#62676C', metal: '#8E9194', metalLight: '#BFC2C3', scale: '#C6CACC',
    ceramic: '#E3DACA', glass: '#9DB9BF', water: '#8FB3BC', tile: '#D9D3C6', brick: '#3A3836', earth: '#8B7A63', geofoam: '#ECEAE4',
    membrane: '#3E3F42', sheet: '#85868A', airBarrier: '#6E7F70', polyiso: '#E4D39C', board: '#D9D5CA', curb: '#B9AD93', wool: '#CDBE94'
  }
};
