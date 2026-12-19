from pathlib import Path
import sys,torch,spandrel,numpy as np
from PIL import Image
model=spandrel.ModelLoader().load_from_file(str(next(Path('../../InvokeAI/models').glob('*/*AnimeSharp*.safetensors')))).cuda().eval()
with torch.inference_mode():
 for i in sys.argv[1:]:
  im=Image.open(f'art/{i}.png').convert('RGB')
  w,h=im.size
  out=Image.new('RGB',(2*w,2*h))
  for y in range(0,h,512):
   for x in range(0,w,512):
    a=torch.tensor(np.array(im.crop((x,y,x+512,y+512))),device='cuda').permute(2,0,1)[None].float()/255
    with torch.autocast('cuda',dtype=torch.float16): b=model(a)
    out.paste(Image.fromarray(b[0].permute(1,2,0).float().clamp(0,1).mul(255).round().byte().cpu().numpy()),(2*x,2*y))
  out.save(f'art/{i}x.png');print(i,flush=True)
