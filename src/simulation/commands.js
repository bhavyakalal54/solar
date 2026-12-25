// One-off camera requests from the interface to the render loop (fly here,
// zoom, start the tour). The loop drains the queue once per frame.
const queue = [];

export const sendCommand = (command) => {
  queue.push(command);
};

export const takeCommands = () => queue.splice(0, queue.length);
