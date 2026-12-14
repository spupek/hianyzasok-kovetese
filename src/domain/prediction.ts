// Business logic: end-of-year absence prediction.
// Empirical Bayes + recent 5-week trend + seasonality + 85% Compound Poisson band.
// Pure function – no DOM, no global state.
import { LIMIT } from "../constants.js";
import { parseISO } from "../utils/date.js";
import type { Calendar, LogItem, Prediction } from "./types.js";

/**
 * Predict the total missed hours by the end of the school year.
 */
export function predict(cal: Calendar, logs: LogItem[]): Prediction {
  const N = cal.totalActive;
  const totalLogged = logs.reduce((s, x) => s + Number(x.hours), 0);
  if (!N || !logs.length || !totalLogged)
    return { hasData: false, totalLogged };

  const obsDays = Math.max(1, cal.elapsed);
  const recentWin = Math.min(25, obsDays);
  const recentStart = Math.max(0, obsDays - recentWin);

  let pastHours = 0,
    futureScheduled = 0,
    recentHours = 0;
  logs.forEach((item) => {
    const t = parseISO(item.date);
    const h = Number(item.hours) || 0;
    if (t > cal.tUTC && cal.tUTC <= cal.eUTC) {
      futureScheduled += h;
    } else {
      pastHours += h;
      let aIdx = 0;
      for (let i = 0; i < cal.activeDays.length; i++) {
        if (cal.activeDays[i]!.utc <= t) aIdx = i;
        else break;
      }
      if (aIdx >= recentStart) recentHours += h;
    }
  });

  const sumW = cal.activeDays.reduce((s, d) => s + d.weight, 0) || N;
  const norm = N / sumW;

  let effElapsed = 0,
    effRem = 0,
    effRecent = 0;
  for (let i = 0; i < N; i++) {
    const w = cal.activeDays[i]!.weight * norm;
    if (i < obsDays) {
      effElapsed += w;
      if (i >= recentStart) effRecent += w;
    } else {
      effRem += w;
    }
  }
  effElapsed = Math.max(1, effElapsed);

  // Gamma-Poisson Bayes rate (k0 = 10 days, mu0 = 0.25 h/day ≈ 46 h/school year)
  const bayesRate = (pastHours + 10 * 0.25) / (effElapsed + 10);
  const recentRate = effRecent >= 5 ? recentHours / effRecent : bayesRate;
  const alpha = obsDays >= 15 ? 0.3 : (obsDays / 15) * 0.15;
  const dailyRate = (1 - alpha) * bayesRate + alpha * recentRate;

  const expFuture = dailyRate * effRem;
  const expected = Math.round(pastHours + futureScheduled + expFuture);
  const linear = Math.round((pastHours / obsDays) * N + futureScheduled);

  const stdRem = Math.sqrt(5.0 * Math.max(0.05, dailyRate) * effRem);
  const upper85 = Math.round(
    pastHours + futureScheduled + expFuture + 1.04 * stdRem,
  );
  const lower85 = Math.max(
    totalLogged,
    Math.round(
      pastHours + futureScheduled + Math.max(0, expFuture - 1.04 * stdRem),
    ),
  );

  let hitDate: string | null = null;
  if (totalLogged >= LIMIT) {
    hitDate = cal.tISO;
  } else if (expected >= LIMIT && dailyRate > 0) {
    let run = pastHours + futureScheduled;
    for (let i = obsDays; i < N; i++) {
      run += dailyRate * cal.activeDays[i]!.weight * norm;
      if (run >= LIMIT) {
        hitDate = cal.activeDays[i]!.iso;
        break;
      }
    }
  }

  // Estimate the date when the expected total will be reached.
  // If expected >= LIMIT, use hitDate (or end of school year).
  // Otherwise, estimate based on dailyRate and remaining active days.
  let estimateDate: string | null = null;
  if (expected >= LIMIT) {
    estimateDate = hitDate ?? cal.activeDays[N - 1]?.iso ?? null;
  } else if (dailyRate > 0 && expected > totalLogged) {
    // Calculate how many more active days are needed to reach expected
    const remainingHours = expected - totalLogged;
    let daysNeeded = 0;
    let run = totalLogged;
    for (let i = obsDays; i < N; i++) {
      run += dailyRate * cal.activeDays[i]!.weight * norm;
      daysNeeded++;
      if (run >= expected) {
        estimateDate = cal.activeDays[i]!.iso;
        break;
      }
    }
    // If we didn't reach expected within the school year, use the last day
    if (!estimateDate && daysNeeded > 0) {
      estimateDate = cal.activeDays[N - 1]?.iso ?? null;
    }
  }

  return {
    hasData: true,
    totalLogged,
    obsDays,
    remDays: Math.max(0, N - obsDays),
    dailyRate,
    expected,
    linear,
    upper85,
    lower85,
    hitDate,
    estimateDate,
  };
}

/**
 * Predict the total missed hours using ONLY the recent absence window
 * (last 25 active days). No Bayes prior, no blend – pure recent rate.
 * Returns hasData: false if the recent window has no logged hours.
 */
export function predictRecent(cal: Calendar, logs: LogItem[]): Prediction {
  const N = cal.totalActive;
  const totalLogged = logs.reduce((s, x) => s + Number(x.hours), 0);
  if (!N || !logs.length || !totalLogged)
    return { hasData: false, totalLogged };

  const obsDays = Math.max(1, cal.elapsed);
  const recentWin = Math.min(25, obsDays);
  const recentStart = Math.max(0, obsDays - recentWin);

  let recentHours = 0;
  logs.forEach((item) => {
    const t = parseISO(item.date);
    const h = Number(item.hours) || 0;
    // Only count logs that are in the past (not future scheduled)
    if (t > cal.tUTC && cal.tUTC <= cal.eUTC) return; // future log
    let aIdx = 0;
    for (let i = 0; i < cal.activeDays.length; i++) {
      if (cal.activeDays[i]!.utc <= t) aIdx = i;
      else break;
    }
    if (aIdx >= recentStart) recentHours += h;
  });

  if (recentHours === 0) return { hasData: false, totalLogged };

  const sumW = cal.activeDays.reduce((s, d) => s + d.weight, 0) || N;
  const norm = N / sumW;

  let effRecent = 0,
    effRem = 0;
  for (let i = 0; i < N; i++) {
    const w = cal.activeDays[i]!.weight * norm;
    if (i < obsDays) {
      if (i >= recentStart) effRecent += w;
    } else {
      effRem += w;
    }
  }

  if (effRecent < 1) return { hasData: false, totalLogged };

  const dailyRate = recentHours / effRecent;
  const expected = Math.round(totalLogged + dailyRate * effRem);

  let estimateDate: string | null = null;
  if (expected >= LIMIT) {
    // Find the date when the limit is reached
    let run = totalLogged;
    for (let i = obsDays; i < N; i++) {
      run += dailyRate * cal.activeDays[i]!.weight * norm;
      if (run >= LIMIT) {
        estimateDate = cal.activeDays[i]!.iso;
        break;
      }
    }
    if (!estimateDate) estimateDate = cal.activeDays[N - 1]?.iso ?? null;
  } else {
    estimateDate = cal.activeDays[N - 1]?.iso ?? null;
  }

  return {
    hasData: true,
    totalLogged,
    obsDays,
    remDays: Math.max(0, N - obsDays),
    dailyRate,
    expected,
    estimateDate,
  };
}
