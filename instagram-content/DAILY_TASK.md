# Daily task: build and schedule today's posts for @baqiiyaat (Instagram + TikTok)

Runs once a day (early morning, Cairo time) until 2026-12-31. The series started
2026-11-05; Nov 5–6 were built by hand.

Instagram and TikTok get **the same posts at the same times, 3 a day** (4 once the motion video runs).
No Instagram Stories. (Youssef, 2026-12-14 and 2026-12-23: more posts a day were lowering reach.)

| time (Cairo) | Instagram | TikTok |
|---|---|---|
| 12:30 (Friday 13:30) | hadith of the day Reel | hadith of the day |
| 17:00 | the same video as TikTok, as a Reel | verse of the day (even days) or Quranic dua (odd days): the sunset / 20:00 video |
| 21:00 | recitation Reel (`*-reel2.mp4`, full) | recitation: the same Reel cut to 10–15 s (`*-reel2-tiktok.mp4`) |

TikTok videos are 10–15 s; recitation audio and the ayah text start on the first frame (no silent or slow intro).
Hashtags: `#باقيات` plus three topic tags; never `#الباقيات_الصالحات` (the page name is «باقيات»).
Never delete anything already published.

## Steps

1. **Repo.** Work in `/home/user/Gasp` on branch `claude/instagram-post-scheduling-lh0001`.
   If the repo is not there, attach `zeusmess/Gasp` with push access and clone that branch.
   Then `git pull origin claude/instagram-post-scheduling-lh0001`.
2. **Dates.** Each run covers two days: today `D=$(TZ=Africa/Cairo date +%F)` and tomorrow
   `D=$(TZ=Africa/Cairo date -d tomorrow +%F)`, so Buffer's queue never runs empty overnight
   (Buffer e-mails the user when it does). Run steps 3–6c once per day, today first.
   A day is done when `instagram-content/out/$D/` is already committed and its posts are already scheduled on Buffer
   (`list_posts` for both channels with `dueAt` on that date): skip it, do not rebuild it.
   If `out/$D/` exists but some posts are missing on Buffer, skip steps 3–4 and only schedule the missing ones.
   Two days of 4 posts is 8 per channel, within Buffer's 10-post limit.
3. **Voice-over.** `node build_day.js $D --voiceover-text` prints the narrator's script for today's hadith.
   Generate it with ElevenLabs `creative_generate_speech`: model `eleven_multilingual_v2`, voice `F2jHHIMyJTh1pdwoLzNQ`
   (Rawi, calm Fusha narrator), `generations_count` 1. You may add tashkeel to the hadith words for pronunciation, but never change them.
   Poll `creative_get_flow_run_status`, then `curl` the `content_url` to `cache/voiceover/$D.mp3`.
   If it fails (credits, network), skip it: the hadith post falls back to a Quran recitation.
4. **Build.** `cd instagram-content && npm install --silent && node build_day.js $D --only reel2,hadith,sunset,evening`
   (only the posts still published; the dua Stories, reel1 and sunrise are no longer posted).
   Exit code 4 means the series has not started yet, exit code 3 means it is over (after 2026-12-31): report that and stop.
   Note in the report any line saying `audio unavailable` (the Reel was rendered silent,
   usually because `everyayah.com` is not in the environment's allowed network domains).
   Backgrounds are moving nature/mosque clips from Mixkit (`bg.js`, downloaded from `assets.mixkit.co` into `cache/`).
   If a clip cannot be downloaded (`background unavailable`), that post falls back to the colour background: mention it in the report.
   TikTok recitations rotate Egyptian reciters only; a missing ayah falls back to the next reciter.
4b. **Motion video (19:00) — PAUSED: skip this step until the user approves a narrator voice (he rejected the Microsoft voices on 2026-12-22).** `node motion_day.js $D` (in the background, wait for it like the build; about 5 minutes).
   It renders `out/$D/motion.mp4` in the bold-glass design with a free narrator voice (rotating Microsoft Edge voices
   Hamed / Hamdan / Laith, via `tts.py`; it needs `speech.platform.bing.com` in the allowed hosts) and writes `motion.json`
   (the caption). If the Gemini key is saved (network secret for `generativelanguage.googleapis.com`, header
   `x-goog-api-key`), run it as `MOTION_VOICE=gemini node motion_day.js $D` for Google's clearer voices; if that fails, run it
   again without `MOTION_VOICE`. The day's content is in `motion/days.json` (written by hand, through 2026-12-31);
   no entry means no motion video that day: say so in the report. Never edit a hadith's wording there.
   The entry scripts in steps 6b/6c pick the video up automatically when `motion.json` exists.
5. **Push.** `git add instagram-content/out/$D && git commit -m "Daily posts for $D"` and
   `git push origin claude/instagram-post-scheduling-lh0001`. Take the commit SHA.
6. **Schedule.** `node payloads.js $D <sha>` prints one entry per post that is still in the future.
   For each entry call Metricool `createScheduledPost` with its `blogId`, `date` and `info`
   (pass `info` as a JSON string). Do not change the caption text.
   While Metricool is blocked by its account limit (every publish fails), skip this and rely on steps 6b and 6c.
   Note: `payloads.js` still lists the old full schedule (every post on both networks); if Metricool is used again,
   send only the posts that `tiktok_entries.js` and `instagram_entries.js` print, at their times.
6b. **TikTok on Buffer.** `node tiktok_entries.js $D <sha>` prints the day's TikTok posts still in the future
   (12:30 hadith, 17:00 verse or Quranic dua, 19:00 motion video, 21:00 recitation). For each, Buffer `create_post` on the TikTok channel
   `6aff60adece6dfde5f252ec4`, `schedulingType: automatic`, `mode: customScheduled`, `dueAt` as printed, `text` unchanged,
   and one asset `{video:{url}}`. Four posts always fit in Buffer's 10-post limit, so no `send_later` is needed for TikTok.
   Skip a post already scheduled on Buffer at that time.
6c. **Instagram on Buffer.** `node instagram_entries.js $D <sha>` prints the day's Instagram posts still in the future
   (the same as TikTok, all Reels: 12:30 hadith, 17:00 verse or dua, 19:00 motion video, 21:00 recitation). For each, Buffer `create_post` on the Instagram channel `6b205295b77058c040c32105`
   (@baqiiyaat, business), `schedulingType: automatic`, `mode: customScheduled`, `dueAt` as printed,
   `metadata:{instagram:{type:'reel', shouldShareToFeed:true}}`, `text` unchanged, asset `{video:{url}}`.
   Four posts always fit in Buffer's 10-post limit. Skip a post already scheduled on Buffer at that time.
   Create posts one at a time; after a worker restart check `list_posts` before continuing, so nothing is duplicated.
7. **Report.** One short message in Egyptian Arabic: the times of the posts, the ayah of each Reel,
   whether the recitation audio was included, how many TikTok and Instagram posts went to Buffer, and any post that failed
   (check Buffer `list_posts` with status error/sent for the previous day).

Never invent or retype Quran text: it comes only from `quran-json` via `build_day.js`.
