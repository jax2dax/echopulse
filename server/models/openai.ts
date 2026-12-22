import OpenAI from "openai";
import { INTRODUCTION } from "../introduction.ts";
const client = new OpenAI();

export async function* streamReply(instruction: string ,message:string){
    //# CReate the pipe
    const stream = await client.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        instructions: INTRODUCTION,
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


/*
event types
event: response.created
event: response.in_progress
event: response.output_item.added
event: response.content_part.added
event: response.output_text.delta
event: response.output_text.delta
event: response.output_text.done
event: response.content_part.done
event: response.output_item.done
event: response.completed
*/