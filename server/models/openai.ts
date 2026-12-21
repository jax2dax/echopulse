import OpenAI from "openai";

const client = new OpenAI();

export async function* streamReply(message:string){
    //# CReate the pipe
    const stream = await client.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        input:message,
        stream:true,
    });
    //# LOOP Through the incoming stream
    for await (const event of stream){
        console.log("event:", event.type);
        if(event.type==="response.output_text.delta"){
            yield event.delta;
        }
    }
}
