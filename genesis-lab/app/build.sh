#!/bin/bash
# builds genesis.wasm (SIMD) and genesis-plain.wasm (older phones)
set -e; cd "$(dirname "$0")"
F="--target=wasm32 -O3 -std=c++20 -nostdinc -nostdinc++ -Ishim -fno-exceptions -fno-rtti -fno-math-errno -ffp-contract=off -fno-threadsafe-statics -mbulk-memory -Wno-everything"
EX="g_malloc g_free g_fspec lv_new lv_del lv_run lv_load lv_set lv_state lv_diag lv_terms lv_lyap lv_time lv_blend lv_theta g_start g_det descr"
for v in simd plain; do S=; [ $v = simd ] && S=-msimd128; mkdir -p o; for f in phone descr rt; do X=; [ $f = rt ] && X=-fno-builtin; clang++ $F $S $X -fno-builtin-memset -fno-builtin-memcpy -fno-builtin-memmove -c $f.cpp -o o/$f-$v.o; done
wasm-ld --no-entry --strip-all --gc-sections -z stack-size=1048576 --initial-memory=8388608 --max-memory=134217728 $(for e in $EX; do echo --export=$e; done) o/phone-$v.o o/descr-$v.o o/rt-$v.o -o genesis-$v.wasm; done
ls -la *.wasm; for w in genesis-*.wasm; do gzip -9 -c $w | wc -c; done
