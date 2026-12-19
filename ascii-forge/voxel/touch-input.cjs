// Chromium protocol input, not synthetic DOM events or physical-phone evidence.
async function chromiumTouchInput(page){
  const session=await page.context().newCDPSession(page);let x=0,y=0,down=false,closed=false;
  const send=type=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,id:1,radiusX:1,radiusY:1,force:1}]});
  return {
    async move(nextX,nextY){if(closed)throw Error('Touch driver closed');x=nextX;y=nextY;if(down)await send('touchMove');},
    async down(){if(closed||down)throw Error('Invalid touch start');await send('touchStart');down=true;},
    async up(){if(closed||!down)throw Error('Invalid touch end');await send('touchEnd');down=false;},
    async cancel(){if(closed||!down)throw Error('Invalid touch cancel');await send('touchCancel');down=false;},
    async close(){if(closed)return;try{if(down)await send('touchCancel');}finally{down=false;closed=true;await session.detach();}}
  };
}
module.exports={chromiumTouchInput};
