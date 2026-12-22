import asyncio, json, sys, edge_tts
async def main(text, voice, out, rate="-6%"):
    import os; c = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary", proxy=os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy"))
    words = []
    with open(out, "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary": words.append({"t": ch["offset"]/1e7, "d": ch["duration"]/1e7, "w": ch["text"]})
    json.dump(words, open(out + ".json", "w"), ensure_ascii=False)
asyncio.run(main(*sys.argv[1:]))
