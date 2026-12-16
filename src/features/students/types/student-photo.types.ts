export type PhotoInfo = {
  has_photo: boolean;
  photo_version: string | null;
  photo_updated_at: string | null;
};

export type PhotoSize = "portrait" | "thumbnail";
