 const FAKE_REPLY = [
  "Hello! ", "Let me ", "show you ", "something. ",
  "[box1 spin 2] ",
  "See, ", "it's spinning. ", "Now faster— ",
  "[box1 spin 6] ",
  "and now ", "I'll stop it. ",
  "[box1 spin 0]",
];

const sleep = (ms: number) => new Promise((resolve)=>{setTimeout(resolve, ms)});
export async function* streamReply(){
    for(const chunck of FAKE_REPLY){
        yield chunck;
        await sleep(500);
    }
}