// Server colors identify seats, paths and moves. The board skin starts with
// blue at the bottom left and follows the same clockwise order as the server.
const blue =   { name: 'blue',   primary: '#27aeff', shade: '#104968', pin: '#12567f' };
const red =    { name: 'red',    primary: '#e81e24', shade: '#670d10', pin: '#700a0f' };
const green =  { name: 'green',  primary: '#00a446', shade: '#004921', pin: '#004c21' };
const yellow = { name: 'yellow', primary: '#ffdf17', shade: '#796609', pin: '#c5a609' };

export const COLOR_THEME = { red: blue, green: red, yellow: green, blue: yellow };
export const PLAYER_COLORS = Object.keys(COLOR_THEME);
