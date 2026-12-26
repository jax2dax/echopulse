import OpenAI from "openai";
const client = new OpenAI();
//#this is a call from the server to the ai, to start the stream of pieces from the ai to the server
// One turn of the conversation, as the model needs it (no `time`: it doesn't use raw milliseconds).
type Turn = { role: "user" | "assistant"; content: string };
// HINT: a type here is private to this file, like a variable. What word did you put in front of
//       `async function* streamReply` so eval.ts could use it? This line needs the same word.
export type Effort = "none" | "minimal" | "low" | "medium" | "high";

export async function* streamReply(instruction: string, messages: Turn[], model = process.env.OPENAI_MODEL || "gpt-4o-mini",effort?: Effort) {    //# CReate the pipe
    const stream = await client.responses.create({
        model: model,
        instructions: instruction,                                       // the route decides the introduction
        input: messages.map((m) => ({ role: m.role, content: m.content })), // the WHOLE conversation, without `time`
        stream:true,
        ...(effort ? { reasoning: { effort } } : {}),
    });
    //# LOOP Through the incoming stream
    for await (const event of stream){
        //console.log("event:", event.type);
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