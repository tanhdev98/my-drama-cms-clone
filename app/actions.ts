"use server";

import crypto from "crypto";
import { cookies } from "next/headers";

function generateSignature(params: Record<string, any>, token: string): string {
  const sortedKeys = Object.keys(params).sort();
  const baseString = sortedKeys.map((key) => `${key}=${params[key]}`).join("&");
  const finalString = baseString + token;
  return crypto.createHash("md5").update(finalString).digest("hex");
}

// --- FETCH VIDEOS LIST FUNCTION (PAGINATED) ---
export async function fetchVideosPage(page: number = 1, pageSize: number = 100, title?: string) {
  try {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const authParams = { role_id: 417000157, timestamp: timestamp, user_id: 417000157 };
    const sign = generateSignature(authParams, "c4e109e89e2869e9e79d734acd97cae0");

    const controller: any = {};
    if (title && title.trim() !== "") controller.title = title;

    const body = {
      auth_info: { ...authParams, sign: sign },
      page_info: { page: page, page_size: pageSize },
      controller: controller
    };

    const apiUrl = "https://open-api.bytedrama.com/bytedrama/open/api/sp/file/list";

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store"
    });

    const result = await response.json();
    const dataChunk = result.data || [];

    return {
      videos: Array.isArray(dataChunk) ? dataChunk : [],
      hasMore: Array.isArray(dataChunk) && dataChunk.length === pageSize
    };
  } catch (error) {
    return { videos: [], hasMore: false };
  }
}

// --- LEGACY FUNCTION FOR BACKWARD COMPATIBILITY (SEARCH ONLY) ---
export async function fetchVideos(title?: string) {
  // Only used for search, returns first page
  const result = await fetchVideosPage(1, 100, title);
  return result.videos;
}

// --- FETCH ALL EPISODES BY CALLING API MULTIPLE TIMES ---
export async function fetchAllEpisodes(fileId: number, totalEpisodes: number) {
  const allEpisodes: any[] = [];
  const pageSize = 15; // API always returns 15 episodes per page
  const maxPages = Math.ceil(totalEpisodes / pageSize);

  try {
    // Fetch all pages sequentially
    for (let page = 1; page <= maxPages; page++) {
      const result = await fetchDownloadLinks(fileId, page, pageSize);

      if (result.episodes && Array.isArray(result.episodes) && result.episodes.length > 0) {
        // Remove duplicates before adding
        // const existingIndexes = new Set(allEpisodes.map((ep: any) => ep.index));
        // const newEpisodes = result.episodes.filter((ep: any) => !existingIndexes.has(ep.index));

        // allEpisodes.push(...newEpisodes);
        allEpisodes.push(...result.episodes);

        // If we got fewer than pageSize, we've reached the end
        if (result.episodes.length < pageSize) {
          break;
        }
      } else {
        break;
      }

      // Small delay to avoid rate limiting
      if (page < maxPages) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    // Sort all episodes by index
    allEpisodes.sort((a: any, b: any) => Number(a.index) - Number(b.index));

    return {
      episodes: allEpisodes,
      hasMore: false
    };
  } catch (error) {
    return {
      episodes: allEpisodes, // Return what we have so far
      hasMore: false
    };
  }
}

// --- DOWNLOAD FUNCTION (PAGINATED) ---
export async function fetchDownloadLinks(fileId: number, page: number = 1, pageSize: number = 15) {
  try {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const authParams = { role_id: 417000157, timestamp: timestamp, user_id: 417000157 };
    const sign = generateSignature(authParams, "c4e109e89e2869e9e79d734acd97cae0");

    const body = {
      auth_info: { ...authParams, sign: sign },
      page_info: { page: page, page_size: pageSize },
      controller: { download_config: [{ file_id: fileId }] }
    };

    const apiUrl = "https://open-api.bytedrama.com/bytedrama/open/api/sp/file/download";

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store"
    });

    const result = await response.json();
    const episodeList = result.data?.[0]?.episode_list || [];

    return {
      episodes: Array.isArray(episodeList) ? episodeList : [],
      hasMore: Array.isArray(episodeList) && episodeList.length === pageSize,
      fullResponse: result // Include full response for debugging
    };
  } catch (error) {
    return { episodes: [], hasMore: false };
  }
}

// --- AUTHENTICATION FUNCTIONS ---
const VALID_EMAIL = "mkt@tevo.app";
const VALID_PASSWORD = "Tevo@123";

export async function login(email: string, password: string) {
  if (email === VALID_EMAIL && password === VALID_PASSWORD) {
    const cookieStore = await cookies();
    cookieStore.set("auth_session", "authenticated", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });
    return { success: true };
  }
  return { success: false, error: "Invalid email or password" };
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("auth_session");
  return { success: true };
}

export async function checkAuth() {
  const cookieStore = await cookies();
  const session = cookieStore.get("auth_session");
  return session?.value === "authenticated";
}
