# Soundtrack Edition and Development Checkpoint brief

Sent by Will in the project chat on 28 November 2026, together with `Anatolia-81-Audio.zip` (whose contents are kept byte for byte in `audio/originals/`).

---

ANATOLIA 81 — Soundtrack Edition & Development Checkpoint

We are approaching our current session usage limit. I want to establish a polished, stable, playable development checkpoint before undertaking any further major work.

I have supplied Anatolia-81-Audio.zip, containing seven original Suno-generated instrumental compositions, consistently named MP3 files, an audio manifest and a README.

Extract and inspect the supplied package, then integrate the soundtrack into the latest existing version of Anatolia 81.

## 1. Soundtrack integration

Use the following assignments:

* tur-menu.mp3 — Crossroads of Anatolia: main menu and campaign selection.
* tur-peace.mp3 — Caravan Routes: peaceful gameplay.
* tur-peace-02.mp3 — Anatolian Dawn: peaceful gameplay.
* tur-peace-03.mp3 — Candlelit Academies: peaceful gameplay.
* tur-war.mp3 — Imperial Advance: military conflict.
* tur-victory.mp3 — The Anatolian Triumph: campaign victory.
* tur-defeat.mp3 — The Last Banner: campaign defeat.

Implement the following:

* Begin menu music following the first appropriate user interaction, respecting browser autoplay restrictions.
* Rotate between the three peaceful gameplay compositions without immediately repeating tracks.
* Transition naturally between peaceful and military music according to actual gameplay conditions.
* Do not restart military music every time an individual military action occurs.
* Resume peaceful music when military conflict concludes.
* Play the appropriate victory or defeat composition at the end of a campaign.
* Implement smooth crossfades between compositions, ideally lasting approximately 2–4 seconds.
* Prevent unintended overlapping tracks, repeated playback triggers and excessive audio volume.
* Pause or manage playback appropriately when restarting a campaign or returning to the main menu.

## 2. Audio controls

Retain and improve the existing audio controls where necessary.

* Independent music and sound-effect volume sliders.
* Music mute and unmute functionality.
* Persistent audio preferences using the existing settings architecture.
* Retain all existing synthesised gameplay sound effects.
* Gracefully handle missing or unavailable audio assets.

The music should complement gameplay rather than overwhelm it. Set a tasteful default music volume.

## 3. Asset optimisation

The supplied MP3 recordings total approximately 28 MB.

Exercise your own technical judgement regarding audio compression. If suitable tools are available, optimise the music to approximately 128 kbps or an equivalent efficient format while preserving stereo playback and reasonable musical quality.

Preserve the original supplied audio files separately.

Produce a self-contained standalone HTML edition with embedded audio assets that does not require an internet connection for soundtrack playback.

Avoid unnecessary duplication of embedded audio data.

## 4. Preserve the existing game

Do not remove, simplify or regress any existing functionality, including:

* All eight geographical campaigns.
* Existing artwork and character portraits.
* Three-dimensional terrain and map rendering.
* Economic and military systems.
* Diplomacy and research.
* Historical advisers and council members.
* Scholar Mode.
* Existing save and load functionality.
* Tutorials and interface features.

The supplied soundtrack is Anatolian in character. Use it as a temporary shared soundtrack for the other campaigns if necessary, but structure the integration so that campaign-specific soundtracks can be added in future.

Do not undertake another major graphical redesign or gameplay expansion during this session.

## 5. Testing

Conduct focused regression testing:

* Main menu music activation.
* Peaceful soundtrack rotation.
* War and peace transitions.
* Victory and defeat playback.
* Volume controls and muting.
* Restarting and loading campaigns.
* Offline soundtrack functionality.
* Existing gameplay functionality.

Fix any material issues introduced by the audio integration.

## 6. Development checkpoint

Save the final playable standalone deliverable as:

Anatolia-81-Soundtrack-Edition.html

Preserve the previous game version as a backup.

Additionally, produce a DEVELOPMENT-CHECKPOINT.md file recording:

* Current game architecture.
* Implemented features.
* Existing artwork and asset inventory.
* Newly integrated musical soundtrack.
* Outstanding artwork requirements.
* Outstanding environmental audio and recorded sound effects.
* Known bugs and technical limitations.
* Prioritised recommendations for the next development session.

We have deliberately deferred recorded sound effects and environmental ambience because the generated results were not sufficiently convincing.

Please exercise your own technical and artistic judgement wherever necessary, but prioritise stability, polish, efficient implementation and conservation of remaining session usage.

The objective is a genuinely enjoyable, playable interim release that we can retain permanently and build upon in a future session.
