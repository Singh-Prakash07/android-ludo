export const placeNames = ['First', 'Second', 'Third', 'Fourth'];

// The server sends colors clockwise starting in the upper left. Rotate the
// view once per seat, never per turn, so everyone can play from their side.
export function tableLayout(colors, ownColor) {
  const bottomLeft = colors.indexOf(ownColor);
  const corner = (offset) => colors[(bottomLeft + offset) % colors.length];
  return {
    rotation: (3 - bottomLeft) * 90,
    corners: { nw: corner(1), ne: corner(2), se: corner(3), sw: ownColor },
  };
}

export function activeSeat(current, event, animating) {
  // Python has already passed the turn when a roll has no moves.
  return animating && event.color ? event.color : current.color;
}
