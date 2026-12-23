#!/usr/bin/env bash
# Inspector Safety revisions review: the reviewer's probes, in the order run. Each step is one labelled run through
# spec-runs.sh; the artifact is named by REVIEW_OUT_DIR (out-experimental: the revised head; out-8124: the reviewed head;
# out-base: main; out-t-<name>: a control). Usage: probe-queue.sh <worktree> <review dir> <scratch dir> <step>...
set -u
WT=$1; D=$2; SCR=$3; shift 3
R () { "$D/probes/spec-runs.sh" "$WT" "$D" "$SCR" "$@"; }
V091="REVIEW_PROJECT=composer-experimental"; V10="REVIEW_PROJECT=composer-experimental-a2ui-1.0"
for step in "$@"; do case $step in
  # One tap, repeated, inside and outside the edge.
  e1) R edge edge-taps-at-the-revised-head-0.9.1 zz-accept2-edge.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3362;;
  # Again, the probe's stop corrected: the routes that did not complete, and a state's removal at more sizes.
  e1b) R edge edge-taps-menu-and-canvas-at-the-revised-head-0.9.1 zz-accept2-edge.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3362 ACCEPT_ROUTES=menu,canvas;
       R edge edge-taps-state-removal-at-the-revised-head-0.9.1 zz-accept2-edge.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3362 ACCEPT_ROUTES=state-remove;;
  # A third time for the menu and the canvas: the stop was also armed from the moment the recorder was installed.
  e1c) R edge edge-taps-menu-and-canvas-at-the-revised-head-0.9.1-again zz-accept2-edge.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3367 ACCEPT_ROUTES=menu,canvas;
       R edge edge-taps-menu-and-canvas-at-8124f74-0.9.1 zz-accept2-edge.spec.ts $V091 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=3 REVIEW_PORT=3367 ACCEPT_ROUTES=menu,canvas ACCEPT_SIZES=280x653,320x568,360x640,640x360,1024x768;
       R edge edge-taps-menu-and-canvas-at-the-revised-head-1.0 zz-accept2-edge.spec.ts $V10 REVIEW_WORKERS=3 REVIEW_PORT=3367 ACCEPT_ROUTES=menu,canvas ACCEPT_SIZES=280x653,320x568,360x640,640x360;;
  # The same taps, from outside the control's left edge, at main, where the acting button stands in the control's own place.
  e6) R edge edge-taps-from-outside-the-left-edge-at-main-0.9.1 zz-accept2-edge.spec.ts $V091 REVIEW_OUT_DIR=out-base REVIEW_WORKERS=2 REVIEW_PORT=3368 ACCEPT_TOWARD=-1,0 ACCEPT_ROUTES=withdraw,restore,state-remove-dependents ACCEPT_SIZES=280x653,320x568,360x640,375x548;;
  e2) R edge edge-taps-at-the-revised-head-1.0 zz-accept2-edge.spec.ts $V10 REVIEW_WORKERS=3 REVIEW_PORT=3362 ACCEPT_SIZES=320x568,360x640,640x360;;
  e3) R edge edge-taps-at-8124f74-0.9.1 zz-accept2-edge.spec.ts $V091 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=3 REVIEW_PORT=3362 ACCEPT_SIZES=320x568,360x640,375x548,640x360,1024x768;;
  e4) R edge edge-taps-inspector-controls-at-main-0.9.1 zz-accept2-edge.spec.ts $V091 REVIEW_OUT_DIR=out-base REVIEW_WORKERS=3 REVIEW_PORT=3362 ACCEPT_RADII=1,16 ACCEPT_ROUTES=withdraw-sample,restore-sample,state-remove-dependents ACCEPT_SIZES=320x568,360x640,375x548,1024x768;;
  e5) R edge edge-taps-inspector-controls-at-8124f74-1.0 zz-accept2-edge.spec.ts $V10 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=3 REVIEW_PORT=3362 ACCEPT_RADII=1,16 ACCEPT_ROUTES=withdraw-sample,restore-sample ACCEPT_SIZES=320x568,360x640,375x548;;
  # Where the buttons rest, and whether they can be seen and read.
  v1) R view rest-and-view-at-the-revised-head-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3363 ACCEPT_PART=V ACCEPT_PLACES=4 "ACCEPT_TEXT=as it is|another typeface|WCAG 1.4.12 spacing" -- -g "^V |V [a-z]";;
  # The first sweep again, unchanged: how much the resting places differ from one run to the next of the same build.
  v1b) R view rest-and-view-at-the-revised-head-0.9.1-again zz-accept2-view.spec.ts $V091 REVIEW_WORKERS=2 REVIEW_PORT=3371 ACCEPT_PART=V ACCEPT_PLACES=4 "ACCEPT_TEXT=as it is|another typeface|WCAG 1.4.12 spacing" -- -g "^V |V [a-z]";;
  v2) R view rest-and-view-narrow-text-wider-and-closer-at-the-revised-head-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3363 ACCEPT_PLACES=6 "ACCEPT_TEXT=wider|closer" ACCEPT_SIZES=280x500,280x568,280x653,300x500,300x568,300x653,320x500,320x568,640x360,667x375 -- -g "V [a-z]";;
  v3) R view rest-and-view-at-the-revised-head-1.0 zz-accept2-view.spec.ts $V10 REVIEW_WORKERS=3 REVIEW_PORT=3363 ACCEPT_PLACES=4 "ACCEPT_TEXT=as it is|another typeface" ACCEPT_SIZES=280x568,280x653,300x568,300x653,320x568,360x653,360x640,390x844,640x360,844x390,1024x768 -- -g "V [a-z]";;
  v4) R view rest-and-view-at-8124f74-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=3 REVIEW_PORT=3363 ACCEPT_PLACES=4 "ACCEPT_TEXT=as it is|another typeface" ACCEPT_SIZES=280x500,280x568,280x653,300x500,300x568,300x653,320x500,320x568,360x653,390x844,412x844,568x320,640x360,844x390,1024x480,1024x768 -- -g "V [a-z]";;
  v5) for c in t15 t16; do R view rest-and-view-first-forms-$c-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_OUT_DIR=out-t-$c REVIEW_WORKERS=3 REVIEW_PORT=3363 ACCEPT_PLACES=6 "ACCEPT_TEXT=as it is|another typeface|wider" ACCEPT_ROUTES=menu-withdraw-project,menu-restore-sample,canvas ACCEPT_SIZES=280x500,280x568,280x653,300x500,300x568,300x653,320x500,320x568,375x548,640x360 -- -g "V [a-z]"; done;;
  v6) for c in narrow24 nofit; do R view rest-and-view-control-$c-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_OUT_DIR=out-t-$c REVIEW_WORKERS=3 REVIEW_PORT=3363 ACCEPT_PLACES=4 "ACCEPT_TEXT=as it is|another typeface|WCAG 1.4.12 spacing" ACCEPT_ROUTES=menu,canvas ACCEPT_SIZES=280x568,300x568,320x568,360x653,390x844,412x844,568x320,640x360,667x375,844x390,1024x480 -- -g "V [a-z]"; done
      R view rest-and-view-control-t14-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_OUT_DIR=out-t-t14 REVIEW_WORKERS=3 REVIEW_PORT=3363 ACCEPT_PART=V ACCEPT_PLACES=4 "ACCEPT_TEXT=as it is|another typeface|WCAG 1.4.12 spacing" ACCEPT_ROUTES=menu,canvas -- -g "V [a-z]";;
  v7) R view opened-by-keyboard-at-the-revised-head-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3363 -- -g "VK ";
      R view opened-by-keyboard-at-the-revised-head-1.0 zz-accept2-view.spec.ts $V10 REVIEW_WORKERS=3 REVIEW_PORT=3363 -- -g "VK ";;
  v9) R view opened-by-keyboard-at-8124f74-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=3 REVIEW_PORT=3363 -- -g "VK ";;
  # A wide, short window, where the page scrolls and not the panel: the canvas's button at both heads.
  v10) for o in out-experimental out-8124; do R view rest-and-view-wide-short-window-canvas-$o-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_OUT_DIR=$o REVIEW_WORKERS=2 REVIEW_PORT=3369 ACCEPT_PLACES=8 "ACCEPT_TEXT=as it is|another typeface|WCAG 1.4.12 spacing" ACCEPT_ROUTES=canvas ACCEPT_SIZES=900x355,900x380,900x400,1024x380,1280x360,1280x400 -- -g "V [a-z]"; done;;
  # The same at the scroll positions of the first sweep (four places), and at many (forty): the one place found there lay between the eight of v10.
  v11) for o in out-experimental out-8124; do for n in 4 40; do R view rest-and-view-wide-short-window-canvas-$n-places-$o-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_OUT_DIR=$o REVIEW_WORKERS=2 REVIEW_PORT=3370 ACCEPT_PLACES=$n "ACCEPT_TEXT=as it is|WCAG 1.4.12 spacing" ACCEPT_ROUTES=canvas ACCEPT_SIZES=900x355,900x380,900x400,1024x380 -- -g "V [a-z]"; done; done;;
  v8) for rate in 4 6; do R view rest-and-view-processor-slowed-$rate-times-at-the-revised-head-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_WORKERS=2 REVIEW_PORT=3363 ACCEPT_THROTTLE=$rate ACCEPT_PLACES=4 "ACCEPT_TEXT=as it is" ACCEPT_SIZES=280x568,300x653,320x568,360x640,390x844,640x360,844x390 -- -g "V [a-z]"; done
      R view rest-and-view-processor-slowed-6-times-control-t14-0.9.1 zz-accept2-view.spec.ts $V091 REVIEW_OUT_DIR=out-t-t14 REVIEW_WORKERS=2 REVIEW_PORT=3363 ACCEPT_THROTTLE=6 ACCEPT_PLACES=4 "ACCEPT_TEXT=as it is" ACCEPT_SIZES=280x568,300x653,320x568,360x640,390x844,640x360,844x390 -- -g "V [a-z]";;
  # The first review's probes, unedited, at the revised head.
  f1) R finger first-review-finger-width-at-the-revised-head-0.9.1 zz-accept-finger.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3364 ACCEPT_ROUTES=playground,menu,canvas;;
  h1) R accept first-review-hazard-map-at-the-revised-head-0.9.1 zz-accept-is.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3365 ACCEPT_PART=H ACCEPT_ROUTES=playground,menu,canvas ACCEPT_SIZES=280x653,320x568,360x640,375x548,390x664,390x844,568x320,640x360,844x390,899x700,1024x480,1440x900;;
  h2) R accept first-review-hazard-map-at-the-revised-head-1.0 zz-accept-is.spec.ts $V10 REVIEW_WORKERS=3 REVIEW_PORT=3365 ACCEPT_PART=H ACCEPT_ROUTES=playground,menu,canvas ACCEPT_SIZES=280x653,320x568,375x548,390x664,640x360,844x390,1440x900;;
  h3) R accept first-review-hazard-map-inspector-controls-at-the-revised-head-0.9.1 zz-accept-is.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3365 ACCEPT_PART=H ACCEPT_ROUTES=state-remove,withdraw-sample,restore-sample ACCEPT_SIZES=280x653,320x568,375x548,640x360,844x390,1024x480,1440x900;;
  d1) R accept first-review-repeated-keyboard-aimed-at-the-revised-head-0.9.1 zz-accept-is.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3365 ACCEPT_PART=D,DT,K,A,AT ACCEPT_SIZES=320x568,640x360;
      R accept first-review-repeated-keyboard-aimed-at-the-revised-head-1.0 zz-accept-is.spec.ts $V10 REVIEW_WORKERS=3 REVIEW_PORT=3365 ACCEPT_PART=D,K,A ACCEPT_SIZES=320x568;;
  d2) R accept first-review-aimed-at-main-0.9.1 zz-accept-is.spec.ts $V091 REVIEW_OUT_DIR=out-base REVIEW_WORKERS=3 REVIEW_PORT=3365 ACCEPT_PART=A,AT ACCEPT_SIZES=320x568,640x360;;
  # The menu's items pressed again for real, four times over at each build, alone: how often a press with no time after the first acts (F-7).
  d3) for o in out-experimental out-8124; do R accept first-review-repeated-presses-menu-four-times-over-$o-0.9.1 zz-accept-is.spec.ts $V091 REVIEW_OUT_DIR=$o REVIEW_WORKERS=1 REVIEW_PORT=3366 ACCEPT_PART=D,DT ACCEPT_ROUTES=menu-restore-sample,menu-withdraw-sample,menu-restore-project ACCEPT_SIZES=320x568,360x640 -- --repeat-each 4; done;;
  # The two buttons used on purpose, at rest.
  g1) R deliberate on-purpose-at-rest-at-the-revised-head-0.9.1 zz-accept2-deliberate.spec.ts $V091 REVIEW_WORKERS=2 REVIEW_PORT=3369;
      R deliberate on-purpose-at-rest-at-the-revised-head-1.0 zz-accept2-deliberate.spec.ts $V10 REVIEW_WORKERS=2 REVIEW_PORT=3369 ACCEPT_SIZES=280x653,360x640,640x360;;
  s1) R accept first-review-scroll-between-presses-at-the-revised-head-0.9.1 zz-accept-is.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3365 ACCEPT_PART=SC;;
  t1) R accept first-review-walk-under-the-tabs-at-the-revised-head-0.9.1 zz-accept-is.spec.ts $V091 REVIEW_WORKERS=3 REVIEW_PORT=3365 ACCEPT_PART=T,TP;;
  # Timing: run alone.
  w1) R window first-review-moment-after-the-press-at-the-revised-head-0.9.1 zz-accept-window.spec.ts $V091 REVIEW_WORKERS=1 REVIEW_PORT=3366;
      R window first-review-moment-after-the-press-at-8124f74-0.9.1-again zz-accept-window.spec.ts $V091 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=1 REVIEW_PORT=3366;;
  i1) R window two-taps-at-the-revised-head-0.9.1 zz-accept2-instant.spec.ts $V091 REVIEW_WORKERS=1 REVIEW_PORT=3366;
      R window two-taps-at-8124f74-0.9.1 zz-accept2-instant.spec.ts $V091 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=1 REVIEW_PORT=3366;;
  i2) R window two-taps-processor-slowed-4-times-at-the-revised-head-0.9.1 zz-accept2-instant.spec.ts $V091 REVIEW_WORKERS=1 REVIEW_PORT=3366 ACCEPT_THROTTLE=4 ACCEPT_ROUTES=menu-restore-sample,menu-withdraw-sample ACCEPT_SIZES=320x568,360x640;
      R window two-taps-processor-slowed-4-times-at-8124f74-0.9.1 zz-accept2-instant.spec.ts $V091 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=1 REVIEW_PORT=3366 ACCEPT_THROTTLE=4 ACCEPT_ROUTES=menu-restore-sample,menu-withdraw-sample ACCEPT_SIZES=320x568,360x640;;
  w2) R window first-review-moment-after-the-press-control-t8-0.9.1 zz-accept-window.spec.ts $V091 REVIEW_OUT_DIR=out-t-t8 REVIEW_WORKERS=1 REVIEW_PORT=3366 ACCEPT_ROUTES=menu-restore-sample;
      R window first-review-moment-after-the-press-control-t14-0.9.1 zz-accept-window.spec.ts $V091 REVIEW_OUT_DIR=out-t-t14 REVIEW_WORKERS=1 REVIEW_PORT=3366 ACCEPT_ROUTES=menu-restore-sample;
      R window two-taps-control-t14-0.9.1 zz-accept2-instant.spec.ts $V091 REVIEW_OUT_DIR=out-t-t14 REVIEW_WORKERS=1 REVIEW_PORT=3366;;
  # The same timing probe with the processor slowed six times: run alone, after everything else.
  w3) R window first-review-moment-after-the-press-processor-slowed-6-times-at-the-revised-head-0.9.1 zz-accept-window.spec.ts $V091 REVIEW_WORKERS=1 REVIEW_PORT=3366 ACCEPT_THROTTLE=6 ACCEPT_ROUTES=menu-restore-sample;
      R window first-review-moment-after-the-press-processor-slowed-6-times-at-8124f74-0.9.1 zz-accept-window.spec.ts $V091 REVIEW_OUT_DIR=out-8124 REVIEW_WORKERS=1 REVIEW_PORT=3366 ACCEPT_THROTTLE=6 ACCEPT_ROUTES=menu-restore-sample;;
esac; done
