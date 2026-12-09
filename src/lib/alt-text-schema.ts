import { z } from "zod";
export const altTextInput = z.object({
  image: z
    .string()
    .max(4_200_000)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
});
export const ALT_TEXT_DAILY_LIMIT = 20;
