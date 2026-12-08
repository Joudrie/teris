// The Sand-mode board for the trailer: four flat layers of clay sand, each broken by a plug
// of the color of the layer above it. Dropping a blue I into the notch in the top layer
// clears blue, which opens the green layer, which pours shut and clears, and so on down:
// one piece, a four-step chain. Plain function so it runs in Node (tests) and in the page.
export function sandBoard(st, GW = 60, GH = 108) {
  const T = 7; // layer thickness in grains
  const set = (x, y, c) => { st.cell[y * GW + x] = c + 1; st.shade[y * GW + x] = (Math.random() * 256) | 0; };
  st.cell.fill(0); st.flash.fill(0);
  const layers = [3, 2, 1, 0]; // bottom to top: red, yellow, green, blue
  const plug = [[27, 33], [26, 34], [24, 36]]; // in red, yellow, green: x from, to
  for (let k = 0; k < 4; k++) {
    for (let y = GH - (k + 1) * T; y < GH - k * T; y++) for (let x = 0; x < GW; x++) {
      let c = layers[k];
      if (k < 3 && x >= plug[k][0] && x < plug[k][1]) c = layers[k + 1];
      if (k === 3 && x >= 18 && x < 42) continue; // the notch
      set(x, y, c);
    }
  }
}
