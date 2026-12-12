export const recipes = {
  city: [
    { id: 'foundation', part: 'arch-foundation', options: { width: 7 } },
    // Cap stones finish 0.012 units below the foundation's nominal facade socket.
    { id: 'facade', part: 'arch-facade', attach: { parent: 'foundation', to: 'facade', from: 'foundation', seatDepth: 0.012 } },
    { id: 'roof', part: 'arch-roof', attach: { parent: 'facade', to: 'roof', from: 'facade' } }
  ],
  dragon: [
    { id: 'body', part: 'dragon-body' },
    { id: 'neck', part: 'dragon-neck', attach: { parent: 'body', to: 'neck', from: 'body' } },
    { id: 'head', part: 'dragon-head', attach: { parent: 'neck', to: 'head', from: 'neck' } },
    { id: 'left-wing', part: 'dragon-wing', options: { side: 'left' }, attach: { parent: 'body', to: 'left-wing', from: 'shoulder' } },
    { id: 'right-wing', part: 'dragon-wing', options: { side: 'right' }, attach: { parent: 'body', to: 'right-wing', from: 'shoulder' } },
    { id: 'tail', part: 'dragon-tail', attach: { parent: 'body', to: 'tail', from: 'body' } }
  ],
  firearm: [
    { id: 'receiver', part: 'gun-receiver' },
    { id: 'barrel', part: 'gun-barrel', attach: { parent: 'receiver', to: 'front', from: 'receiver' } },
    { id: 'stock', part: 'gun-stock', attach: { parent: 'receiver', to: 'rear', from: 'receiver' } },
    { id: 'grip', part: 'gun-grip', attach: { parent: 'receiver', to: 'grip', from: 'receiver' } }
  ],
  character: [
    { id: 'body', part: 'char-body' },
    { id: 'head', part: 'char-head', attach: { parent: 'body', to: 'neck', from: 'neck' } },
    { id: 'hair', part: 'char-hair', attach: { parent: 'head', to: 'scalp', from: 'scalp' } },
    { id: 'left-hand', part: 'char-hand', options: { side: 'left' }, attach: { parent: 'body', to: 'left-wrist', from: 'wrist' } },
    { id: 'right-hand', part: 'char-hand', options: { side: 'right' }, attach: { parent: 'body', to: 'right-wrist', from: 'wrist' } }
  ]
};
