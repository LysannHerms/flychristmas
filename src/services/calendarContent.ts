import type {
  CalendarAppData,
  CalendarDay,
  ContentType,
} from "../data/calendar";
import { supabase } from "../auth/supabase";
import { isLocalPreview } from "../utils/calendarTime";

const IMAGE_BUCKET = "calendar-images";
const SIGNED_URL_DURATION = 60 * 60;

const CALENDAR_DAY_COLUMNS =
  "day, title, content_type, message, image_path, audio_url, link_url, app_id, app_data";

interface CalendarDayRow {
  day: number;
  title: string;
  content_type: string;
  message: string | null;
  image_path: string | null;
  audio_url: string | null;
  link_url: string | null;
  app_id: string | null;
  app_data: unknown;
}

function parseAppData(
  value: unknown,
): CalendarAppData | undefined {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return undefined;
  }

  const answers = (
    value as { answers?: unknown }
  ).answers;

  if (!Array.isArray(answers)) {
    return undefined;
  }

  const validAnswers = answers.filter(
    (answer): answer is string =>
      typeof answer === "string" &&
      answer.trim().length > 0,
  );

  return validAnswers.length > 0
    ? { answers: validAnswers }
    : undefined;
}

async function mapCalendarDay(
  data: CalendarDayRow,
): Promise<CalendarDay> {
  let imageUrl: string | undefined;
  let audioUrl: string | undefined;

  if (data.image_path) {
    const imagePath =
      data.image_path.replace(/^\/+/, "");

    const {
      data: signedImage,
      error: imageError,
    } = await supabase!.storage
      .from(IMAGE_BUCKET)
      .createSignedUrl(
        imagePath,
        SIGNED_URL_DURATION,
      );

    if (imageError && data.day !== 22) {
      throw new Error(
        `Das Bild "${imagePath}" konnte nicht geladen werden: ${imageError.message}`,
      );
    }

    // Türchen 22 hat ein eigenes Ersatzmotiv, auch bei fehlender Datei.
    imageUrl = signedImage?.signedUrl;
  }
if (data.audio_url) {
  const audioPath = data.audio_url.replace(/^\/+/, "");

  const { data: signedAudio, error: audioError } =
    await supabase!.storage
      .from(IMAGE_BUCKET)
      .createSignedUrl(audioPath, SIGNED_URL_DURATION);

  if (audioError) {
    console.error("Audio konnte nicht geladen werden:", audioError);
  } else {
    audioUrl = signedAudio.signedUrl;
  }
}
  return {
    day: data.day,
    title: data.title,
    type: data.content_type as ContentType,
    message: data.message ?? "",
    image: imageUrl,
    audioUrl: audioUrl,
    url: data.link_url ?? undefined,
    appId: data.app_id ?? undefined,
    appData: parseAppData(data.app_data),
  };
}

export async function getCalendarDay(
  day: number,
): Promise<CalendarDay | null> {
  if (!supabase) {
    throw new Error(
      "Die Supabase-Verbindung ist nicht eingerichtet.",
    );
  }

  const previewCode =
    import.meta.env.VITE_CALENDAR_PREVIEW_CODE?.trim();

  const result =
    isLocalPreview() && previewCode
      ? await supabase
          .rpc("get_calendar_day_preview", {
            p_day: day,
            p_preview_code: previewCode,
          })
          .maybeSingle()
      : await supabase
          .from("calendar_days")
          .select(CALENDAR_DAY_COLUMNS)
          .eq("day", day)
          .maybeSingle();

  const { data, error } = result;

  if (error) throw error;
  if (!data) return null;

  return mapCalendarDay(
    data as CalendarDayRow,
  );
}

export async function getCalendarApp(
  appId: string,
): Promise<CalendarDay | null> {
  if (!supabase) {
    throw new Error(
      "Die Supabase-Verbindung ist nicht eingerichtet.",
    );
  }

  const { data, error } = await supabase
    .from("calendar_days")
    .select(CALENDAR_DAY_COLUMNS)
    .eq("app_id", appId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return mapCalendarDay(
    data as CalendarDayRow,
  );
}
