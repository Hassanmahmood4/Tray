# Review: The one you lost (v1)

Render: `renders/tray-launch.mp4`, 1920x1080, 30 fps, 33.0 s, H.264 + AAC, 8.9 MB.

## Creative calls
- Built storyline A from STORYLINES.md. B (paper trail) and C (Cmd Ctrl Shift 4) are not built.
- Two scenes in one take: `desktop` (0-21 s) is the Mac screen; `desk` (21-33 s) pulls back from it.
  The laptop screen in `desk` is a still of the desktop scene's last frame, `assets/img/screen-final.png`.
  **If you change the end state of `desktop`, re-snapshot frame 20.95 into that file**, or the cut jumps.
- Captions are the website's highlighter sticky notes. The end card's sticky landing in the tray copies the app icon.
- The Tray panel is rebuilt from the app's real sizes, labels and colors (light appearance), with Inter standing in for SF Pro.
- No Apple logo anywhere: left out of the menu bar and the Download button.

## Measured vs looked at
- `check` passes. Contrast was fixed on the screenshot art. The screenshot art and the camera wrappers are marked
  `data-layout-ignore` / `allow-overflow` on purpose: they are texture and camera moves.
- Kept warnings: `text_below_floor`, because the macOS UI is shown at real size and the camera pushes in when it matters.
  `line_unread`, because the menu bar items pass through frame during camera moves.
- Sound: onsets in the render line up with their pictures (shutter 0.93, click 5.23, paper 23.26/23.86/24.46, note 29.25).
  Measured, not heard. Integrated loudness is -24.7 LUFS with no clipping.
- No music bed: HeyGen isn't signed in. To add one, run `npx hyperframes auth login`, then resolve a `bgm` track.
- Credits: the paper landing sound is CC BY. See `assets/sfx/CREDITS.md`. The other sounds are CC0.

## Weakest shot and next steps
- 6.4-9.3 s: the push-in on the draft relies on the note to say the chart is missing. A faint empty slot outline next to
  the pasted error would make the loss visible without words.
- 21.7-24 s: the left half of the desk is empty until the headline arrives. Bring the claim in earlier, or let the camera
  settle slightly further right.
