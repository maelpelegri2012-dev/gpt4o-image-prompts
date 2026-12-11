#!/usr/bin/env python3
"""Images de personnages 3D semi-réalistes, gratuites et locales (processeur, bf16) pour les « histoires immersives ».
usage : LORA=<pixar-style.safetensors> python3 py/gen_images.py videos/<v>/images.json <dossier_sortie> [nom…]
images.json : [{name, prompt (< 77 jetons CLIP), neg?, seeds:[..], w, h, steps?(6), cfg?(2), lora?(poids du style, 1.6),
               ip?:{ref: visage de référence, scale}, init?: image de départ + strength (variante même cadrage)}]
Modèles (téléchargés une fois depuis Hugging Face dans HF_HOME) : Lykon/dreamshaper-xl-lightning (OpenRAIL++, variante fp16),
h94/IP-Adapter (Apache-2.0 : sdxl_models/ip-adapter-plus-face_sdxl_vit-h + models/image_encoder), LoRA ntc-ai/SDXL-LoRA-slider.pixar-style (MIT).
Installation : pip install torch --index-url https://download.pytorch.org/whl/cpu && pip install diffusers transformers accelerate peft torchsde safetensors
≈ 1 min 45 par image 768x1344 sur 4 cœurs (AMX bf16). Voir docs/STORY_MODE.md § court-métrage 2,5D."""

import json, os, sys, time
import torch
from PIL import Image
torch.set_num_threads(4)
HF = os.environ.get("HF_HOME") or os.path.join(os.path.expanduser("~"), ".cache", "huggingface")
def snap(repo):
    d = os.path.join(HF, "hub", "models--" + repo.replace("/", "--"), "snapshots")
    if not os.path.isdir(d):
        from huggingface_hub import snapshot_download
        pat = {"Lykon/dreamshaper-xl-lightning": ["model_index.json", "scheduler/*", "tokenizer/*", "tokenizer_2/*", "*/config.json", "*.fp16.safetensors"],
               "h94/IP-Adapter": ["sdxl_models/ip-adapter-plus-face_sdxl_vit-h.safetensors", "models/image_encoder/*"]}[repo]
        return snapshot_download(repo, allow_patterns=pat)
    return os.path.join(d, os.listdir(d)[0])
from diffusers import StableDiffusionXLPipeline, DPMSolverSDEScheduler
jobs = json.load(open(sys.argv[1])); out = sys.argv[2]; only = set(sys.argv[3:]); os.makedirs(out, exist_ok=True)
jobs = [j for j in jobs if not only or j["name"] in only]
t0 = time.time()
pipe = StableDiffusionXLPipeline.from_pretrained(snap("Lykon/dreamshaper-xl-lightning"), torch_dtype=torch.bfloat16, variant="fp16", use_safetensors=True)
pipe.scheduler = DPMSolverSDEScheduler.from_config(pipe.scheduler.config, use_karras_sigmas=True)
pipe.set_progress_bar_config(disable=True)
LORA = os.environ.get("LORA")            # chemin d'un LoRA de style (poids par tâche : "lora")
if LORA:
    pipe.load_lora_weights(LORA, adapter_name="style")
ip_loaded = False
if any(j.get("ip") for j in jobs):
    from transformers import CLIPVisionModelWithProjection
    enc = CLIPVisionModelWithProjection.from_pretrained(os.path.join(snap("h94/IP-Adapter"), "models", "image_encoder"), torch_dtype=torch.bfloat16)
    pipe.image_encoder = enc
    pipe.load_ip_adapter(snap("h94/IP-Adapter"), subfolder="sdxl_models", weight_name="ip-adapter-plus-face_sdxl_vit-h.safetensors", image_encoder_folder=None)
    ip_loaded = True
print(f"chargé en {time.time()-t0:.0f}s", flush=True)
NEG = "cartoon, chibi, anime, oversized eyes, deformed, disfigured, extra fingers, bad hands, text, watermark, logo, letters, signature, blurry, lowres, jpeg artifacts, oversaturated, gore, blood, weapon"
for j in jobs:
    for sd in j.get("seeds", [1]):
        dst = os.path.join(out, f"{j['name']}_{sd}.png")
        if os.path.exists(dst): continue
        t = time.time(); kw = {}
        if ip_loaded:
            if j.get("ip"):
                pipe.set_ip_adapter_scale(j["ip"].get("scale", .6)); kw["ip_adapter_image"] = Image.open(j["ip"]["ref"]).convert("RGB")
            else:
                pipe.set_ip_adapter_scale(0.0); kw["ip_adapter_image"] = Image.new("RGB", (224, 224), (128, 128, 128))
        if LORA: pipe.set_adapters(["style"], adapter_weights=[float(j.get("lora", 1.0))])
        g = torch.Generator("cpu").manual_seed(sd)
        if j.get("init"):                    # variante d'une image existante (même cadrage, autre expression)
            global i2i
            if "i2i" not in globals():
                from diffusers import StableDiffusionXLImg2ImgPipeline
                i2i = StableDiffusionXLImg2ImgPipeline.from_pipe(pipe); i2i.set_progress_bar_config(disable=True)
            init = Image.open(j["init"]).convert("RGB")
            im = i2i(prompt=j["prompt"], negative_prompt=j.get("neg", NEG), image=init, strength=j.get("strength", .5),
                     num_inference_steps=j.get("steps", 10), guidance_scale=j.get("cfg", 2.0), generator=g, **kw).images[0]
        else:
            im = pipe(prompt=j["prompt"], negative_prompt=j.get("neg", NEG), width=j.get("w", 768), height=j.get("h", 1344),
                      num_inference_steps=j.get("steps", 6), guidance_scale=j.get("cfg", 2.0), generator=g, **kw).images[0]
        im.save(dst); print(f"{os.path.basename(dst)} {time.time()-t:.0f}s", flush=True)
print(f"fini en {time.time()-t0:.0f}s", flush=True)
