#!/bin/bash
S=/tmp/claude-0/s/833622211653/scratchpad; R=$S/probes/rr-run.sh; export RV_WORKERS=2
$R geo-cilike-10 ci-like rv-10 zz-review/geometry.spec.ts RV_SIZES=280x620,300x580 RV_WIDER=0,1
$R cand-q9-cilike-10 ci-like rv-10 composer-confirmations.spec.ts "RV_GREP=Q9 " RV_MOTION=on
$R cand-rerun-cilike-091 ci-like rv-091 composer-confirmations.spec.ts,composer-interaction-readiness.spec.ts "RV_GREP=Q6 (320x568|375x548)|P6 844x390|P7 800x360" RV_MOTION=on
