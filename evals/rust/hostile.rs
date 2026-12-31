// Metric: share of peer-facing decoders that survive 20k mutated inputs without panicking.
use std::panic::{catch_unwind, AssertUnwindSafe};

fn rnd(s: &mut u64) -> u64 { *s ^= *s << 13; *s ^= *s >> 7; *s ^= *s << 17; *s }

fn survive(id: &str, seed_input: &[u8], f: impl Fn(&[u8])) {
    let mut s = 0x9e37_79b9_7f4a_7c15u64;
    let ok = (0..20_000).all(|_| {
        let mut b = seed_input.to_vec();
        b.truncate((rnd(&mut s) as usize) % (seed_input.len() + 1));
        for _ in 0..1 + rnd(&mut s) % 8 {
            if !b.is_empty() {
                let i = rnd(&mut s) as usize % b.len();
                b[i] = if rnd(&mut s) % 2 == 0 { 0xff } else { rnd(&mut s) as u8 };
            }
        }
        catch_unwind(AssertUnwindSafe(|| f(&b))).is_ok()
    });
    println!("EVAL\tno-panic\t{id}\t{}", u8::from(ok));
}

#[test]
fn eval() {
    let mut gguf = b"GGUF".to_vec();
    for v in [3u32, 0, 0, 1, 0, 4] { gguf.extend(v.to_le_bytes()); }
    gguf.extend([0; 4]);
    gguf.extend(b"abcd");
    for v in [9u32, 8, 2, 0, 1, 0] { gguf.extend(v.to_le_bytes()); }
    gguf.extend([0; 64]);
    survive("gguf model file", &gguf, |b| { let _ = cs_models::gguf::parse(b, None); });
    survive("signed manifest", &[1u8; 256], |b| { let _ = cs_models::SignedManifest::decode_bytes(b); });
    let mut head = vec![0u8; 24];
    head[..4].copy_from_slice(&cs_engine_host::codec::MAGIC.to_le_bytes());
    survive("engine frame header", &head, |b| {
        let mut h = [0u8; 24];
        let n = b.len().min(24);
        h[..n].copy_from_slice(&b[..n]);
        let _ = cs_engine_host::codec::decode_header(&h, 1 << 20);
    });
}
