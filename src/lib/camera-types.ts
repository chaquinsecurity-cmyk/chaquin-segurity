export type CameraKind = "camara" | "videoportero";

export function isCameraKind(value: string): value is CameraKind {
  return value === "camara" || value === "videoportero";
}

export type CameraFeedItem = {
  id: number;
  name: string;
  kind: CameraKind;
  stream_url: string | null;
};

export type SiteCamera = CameraFeedItem & {
  lead_id: number;
  sort_order: number;
};
