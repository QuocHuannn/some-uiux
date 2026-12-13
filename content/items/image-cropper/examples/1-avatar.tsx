"use client";

/* eslint-disable @next/next/no-img-element -- demo preview */
import { useEffect, useRef, useState } from "react";
import { ImageCropper, type ImageCropperHandle } from "@/components/ui/some-uiux/image-cropper/image-cropper";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";

export const title = "Avatar";

export default function ImageCropperAvatarExample() {
  const cropper = useRef<ImageCropperHandle>(null);
  const [open, setOpen] = useState(false);
  const [avatar, setAvatar] = useState<{ url: string; size: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => {
    if (avatar) URL.revokeObjectURL(avatar.url);
  }, [avatar]);

  const save = async () => {
    if (!cropper.current) return;
    setSaving(true);
    try {
      // Exports never upscale: a tight zoom gives fewer than 512 px, so report what was made.
      const canvas = cropper.current.toCanvas({ maxSize: 512 });
      const blob = await cropper.current.toBlob({ maxSize: 512, type: "image/webp", quality: 0.9 });
      setAvatar({ url: URL.createObjectURL(blob), size: canvas ? `${canvas.width}×${canvas.height}` : "" });
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[400px] items-center gap-4 px-4 py-10">
      {avatar ? (
        <img src={avatar.url} alt="Your avatar" className="size-16 flex-none rounded-full border object-cover" />
      ) : (
        <span aria-hidden="true" className="grid size-16 flex-none place-items-center rounded-full bg-muted text-[18px] font-semibold text-muted-foreground">
          MO
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium">Maya Okafor</div>
        <div className="text-[12.5px] text-muted-foreground">{avatar ? `Avatar updated, ${avatar.size}.` : "Shown on runs, comments and invites."}</div>
      </div>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Change
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Crop your avatar"
        description="Drag to move, zoom to fit your face in the circle."
        sheet
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button loading={saving} onClick={save}>
              Save
            </Button>
          </>
        }
      >
        {open && (
          <ImageCropper
            ref={cropper}
            src="/demo/workspace/team-offsite.webp"
            alt="Team photo"
            aspect={1}
            aspects={[]}
            shape="circle"
            height={280}
            className="pb-2"
          />
        )}
      </Dialog>
    </div>
  );
}
