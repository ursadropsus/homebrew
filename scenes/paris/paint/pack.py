"""the paintings as files for the page (run by Blender): <where to>"""
import bpy,numpy as np,glob,os,sys
to=sys.argv[-1]
for f in glob.glob('sheet-*.npy')+glob.glob('plate?.npy')+['depth.npy','flow.npy','cover.npy']:
    n=os.path.basename(f)[:-4]; a=np.load(f); h,w=a.shape[:2]; o=np.ones((h,w,4),np.float32); o[...,:a.shape[2]]=np.clip(a,0,1); exact=n in ('depth','flow','cover')
    i=bpy.data.images.new(n,w,h,alpha=True); i.colorspace_settings.name='Non-Color'; i.alpha_mode='CHANNEL_PACKED'; i.pixels.foreach_set(o[::-1].ravel())
    i.filepath_raw=os.path.join(to,n+'.webp'); i.file_format='WEBP'; i.save(quality=100 if exact else 84 if n[0]=='p' else 74); bpy.data.images.remove(i)
