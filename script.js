/**
 * İftar Vakti – New Tab Countdown
 * Takvim Kaynakları:
 *   - Diyanet İşleri (api.aladhan.com, Method 13)
 *   - Süleymaniye Takvimi (yerel saatler dosyası)
 * Şehirler: Adana, Tokat
 */

(() => {
    "use strict";

    // ── DOM Elements ──
    const countdownEl = document.getElementById("countdown");
    const labelEl = document.getElementById("label");
    const dateInfoEl = document.getElementById("date-info");
    const errorEl = document.getElementById("error");
    const errorMsgEl = document.getElementById("error-message");
    const retryBtn = document.getElementById("retry-btn");
    const citySelect = document.getElementById("city");
    const calendarSelect = document.getElementById("calendar");
    const countdownContainer = document.querySelector(".countdown-container");
    const prayerTimesEl = document.getElementById("prayer-times");
    const calendarDescEl = document.getElementById("calendar-description");

    // ── State ──
    let todayTimings = null;
    let tomorrowTimings = null;
    let tickInterval = null;
    let currentCity = "Adana";
    let currentCalendar = "diyanet"; // "diyanet" | "suleymaniye"

    // ── Constants ──

    // ── Süleymaniye Takvimi – Embedded Data ──
    const SULEYMANIYE_DATA = {
        "Tokat": {
            "2026-02-01": { Seher: "06:10", Imsak: "06:58", Gunes: "07:42", Ogle: "12:48", Ikindi: "15:30", Aksam: "17:53", Yatsi: "18:37", YatsiSonu: "19:24" },
            "2026-02-02": { Seher: "06:10", Imsak: "06:57", Gunes: "07:41", Ogle: "12:48", Ikindi: "15:31", Aksam: "17:54", Yatsi: "18:38", YatsiSonu: "19:25" },
            "2026-02-03": { Seher: "06:09", Imsak: "06:56", Gunes: "07:40", Ogle: "12:48", Ikindi: "15:32", Aksam: "17:55", Yatsi: "18:39", YatsiSonu: "19:26" },
            "2026-02-04": { Seher: "06:08", Imsak: "06:55", Gunes: "07:39", Ogle: "12:48", Ikindi: "15:33", Aksam: "17:56", Yatsi: "18:40", YatsiSonu: "19:27" },
            "2026-02-05": { Seher: "06:07", Imsak: "06:54", Gunes: "07:38", Ogle: "12:48", Ikindi: "15:34", Aksam: "17:58", Yatsi: "18:41", YatsiSonu: "19:28" },
            "2026-02-06": { Seher: "06:06", Imsak: "06:53", Gunes: "07:37", Ogle: "12:48", Ikindi: "15:35", Aksam: "17:59", Yatsi: "18:43", YatsiSonu: "19:29" },
            "2026-02-07": { Seher: "06:05", Imsak: "06:52", Gunes: "07:36", Ogle: "12:48", Ikindi: "15:36", Aksam: "18:00", Yatsi: "18:44", YatsiSonu: "19:31" },
            "2026-02-08": { Seher: "06:04", Imsak: "06:51", Gunes: "07:35", Ogle: "12:48", Ikindi: "15:37", Aksam: "18:01", Yatsi: "18:45", YatsiSonu: "19:32" },
            "2026-02-09": { Seher: "06:03", Imsak: "06:50", Gunes: "07:34", Ogle: "12:48", Ikindi: "15:38", Aksam: "18:02", Yatsi: "18:46", YatsiSonu: "19:33" },
            "2026-02-10": { Seher: "06:02", Imsak: "06:49", Gunes: "07:32", Ogle: "12:49", Ikindi: "15:39", Aksam: "18:04", Yatsi: "18:47", YatsiSonu: "19:34" },
            "2026-02-11": { Seher: "06:01", Imsak: "06:48", Gunes: "07:31", Ogle: "12:49", Ikindi: "15:40", Aksam: "18:05", Yatsi: "18:48", YatsiSonu: "19:35" },
            "2026-02-12": { Seher: "06:00", Imsak: "06:47", Gunes: "07:30", Ogle: "12:49", Ikindi: "15:41", Aksam: "18:06", Yatsi: "18:49", YatsiSonu: "19:36" },
            "2026-02-13": { Seher: "05:59", Imsak: "06:46", Gunes: "07:29", Ogle: "12:49", Ikindi: "15:42", Aksam: "18:07", Yatsi: "18:50", YatsiSonu: "19:37" },
            "2026-02-14": { Seher: "05:58", Imsak: "06:44", Gunes: "07:28", Ogle: "12:48", Ikindi: "15:43", Aksam: "18:08", Yatsi: "18:52", YatsiSonu: "19:38" },
            "2026-02-15": { Seher: "05:57", Imsak: "06:43", Gunes: "07:26", Ogle: "12:48", Ikindi: "15:43", Aksam: "18:10", Yatsi: "18:53", YatsiSonu: "19:39" },
            "2026-02-16": { Seher: "05:56", Imsak: "06:42", Gunes: "07:25", Ogle: "12:48", Ikindi: "15:44", Aksam: "18:11", Yatsi: "18:54", YatsiSonu: "19:40" },
            "2026-02-17": { Seher: "05:54", Imsak: "06:41", Gunes: "07:24", Ogle: "12:48", Ikindi: "15:45", Aksam: "18:12", Yatsi: "18:55", YatsiSonu: "19:41" },
            "2026-02-18": { Seher: "05:53", Imsak: "06:40", Gunes: "07:22", Ogle: "12:48", Ikindi: "15:46", Aksam: "18:13", Yatsi: "18:56", YatsiSonu: "19:42" },
            "2026-02-19": { Seher: "05:52", Imsak: "06:38", Gunes: "07:21", Ogle: "12:48", Ikindi: "15:47", Aksam: "18:14", Yatsi: "18:57", YatsiSonu: "19:43" },
            "2026-02-20": { Seher: "05:51", Imsak: "06:37", Gunes: "07:20", Ogle: "12:48", Ikindi: "15:48", Aksam: "18:16", Yatsi: "18:58", YatsiSonu: "19:45" },
            "2026-02-21": { Seher: "05:49", Imsak: "06:36", Gunes: "07:18", Ogle: "12:48", Ikindi: "15:49", Aksam: "18:17", Yatsi: "18:59", YatsiSonu: "19:46" },
            "2026-02-22": { Seher: "05:48", Imsak: "06:34", Gunes: "07:17", Ogle: "12:48", Ikindi: "15:50", Aksam: "18:18", Yatsi: "19:00", YatsiSonu: "19:47" },
            "2026-02-23": { Seher: "05:47", Imsak: "06:33", Gunes: "07:15", Ogle: "12:48", Ikindi: "15:50", Aksam: "18:19", Yatsi: "19:01", YatsiSonu: "19:48" },
            "2026-02-24": { Seher: "05:45", Imsak: "06:32", Gunes: "07:14", Ogle: "12:48", Ikindi: "15:51", Aksam: "18:20", Yatsi: "19:03", YatsiSonu: "19:49" },
            "2026-02-25": { Seher: "05:44", Imsak: "06:30", Gunes: "07:13", Ogle: "12:47", Ikindi: "15:52", Aksam: "18:21", Yatsi: "19:04", YatsiSonu: "19:50" },
            "2026-02-26": { Seher: "05:42", Imsak: "06:29", Gunes: "07:11", Ogle: "12:47", Ikindi: "15:53", Aksam: "18:22", Yatsi: "19:05", YatsiSonu: "19:51" },
            "2026-02-27": { Seher: "05:41", Imsak: "06:27", Gunes: "07:10", Ogle: "12:47", Ikindi: "15:54", Aksam: "18:24", Yatsi: "19:06", YatsiSonu: "19:52" },
            "2026-02-28": { Seher: "05:40", Imsak: "06:26", Gunes: "07:08", Ogle: "12:47", Ikindi: "15:54", Aksam: "18:25", Yatsi: "19:07", YatsiSonu: "19:53" },
            "2026-03-01": { Seher: "05:38", Imsak: "06:24", Gunes: "07:07", Ogle: "12:47", Ikindi: "15:55", Aksam: "18:26", Yatsi: "19:08", YatsiSonu: "19:54" },
            "2026-03-02": { Seher: "05:37", Imsak: "06:23", Gunes: "07:05", Ogle: "12:47", Ikindi: "15:56", Aksam: "18:27", Yatsi: "19:09", YatsiSonu: "19:55" },
            "2026-03-03": { Seher: "05:35", Imsak: "06:21", Gunes: "07:04", Ogle: "12:46", Ikindi: "15:56", Aksam: "18:28", Yatsi: "19:10", YatsiSonu: "19:56" },
            "2026-03-04": { Seher: "05:34", Imsak: "06:20", Gunes: "07:02", Ogle: "12:46", Ikindi: "15:57", Aksam: "18:29", Yatsi: "19:11", YatsiSonu: "19:58" },
            "2026-03-05": { Seher: "05:32", Imsak: "06:18", Gunes: "07:01", Ogle: "12:46", Ikindi: "15:58", Aksam: "18:30", Yatsi: "19:12", YatsiSonu: "19:59" },
            "2026-03-06": { Seher: "05:31", Imsak: "06:17", Gunes: "06:59", Ogle: "12:46", Ikindi: "15:59", Aksam: "18:31", Yatsi: "19:13", YatsiSonu: "20:00" },
            "2026-03-07": { Seher: "05:29", Imsak: "06:15", Gunes: "06:57", Ogle: "12:45", Ikindi: "15:59", Aksam: "18:32", Yatsi: "19:14", YatsiSonu: "20:01" },
            "2026-03-08": { Seher: "05:27", Imsak: "06:14", Gunes: "06:56", Ogle: "12:45", Ikindi: "16:00", Aksam: "18:34", Yatsi: "19:16", YatsiSonu: "20:02" },
            "2026-03-09": { Seher: "05:26", Imsak: "06:12", Gunes: "06:54", Ogle: "12:45", Ikindi: "16:01", Aksam: "18:35", Yatsi: "19:17", YatsiSonu: "20:03" },
            "2026-03-10": { Seher: "05:24", Imsak: "06:11", Gunes: "06:53", Ogle: "12:45", Ikindi: "16:01", Aksam: "18:36", Yatsi: "19:18", YatsiSonu: "20:04" },
            "2026-03-11": { Seher: "05:22", Imsak: "06:09", Gunes: "06:51", Ogle: "12:44", Ikindi: "16:02", Aksam: "18:37", Yatsi: "19:19", YatsiSonu: "20:05" },
            "2026-03-12": { Seher: "05:21", Imsak: "06:07", Gunes: "06:49", Ogle: "12:44", Ikindi: "16:02", Aksam: "18:38", Yatsi: "19:20", YatsiSonu: "20:06" },
            "2026-03-13": { Seher: "05:19", Imsak: "06:06", Gunes: "06:48", Ogle: "12:44", Ikindi: "16:03", Aksam: "18:39", Yatsi: "19:21", YatsiSonu: "20:08" },
            "2026-03-14": { Seher: "05:17", Imsak: "06:04", Gunes: "06:46", Ogle: "12:44", Ikindi: "16:04", Aksam: "18:40", Yatsi: "19:22", YatsiSonu: "20:09" },
            "2026-03-15": { Seher: "05:16", Imsak: "06:03", Gunes: "06:45", Ogle: "12:43", Ikindi: "16:04", Aksam: "18:41", Yatsi: "19:23", YatsiSonu: "20:10" },
            "2026-03-16": { Seher: "05:14", Imsak: "06:01", Gunes: "06:43", Ogle: "12:43", Ikindi: "16:05", Aksam: "18:42", Yatsi: "19:24", YatsiSonu: "20:11" },
            "2026-03-17": { Seher: "05:12", Imsak: "05:59", Gunes: "06:41", Ogle: "12:43", Ikindi: "16:05", Aksam: "18:43", Yatsi: "19:25", YatsiSonu: "20:12" },
            "2026-03-18": { Seher: "05:11", Imsak: "05:58", Gunes: "06:40", Ogle: "12:42", Ikindi: "16:06", Aksam: "18:44", Yatsi: "19:26", YatsiSonu: "20:13" },
            "2026-03-19": { Seher: "05:09", Imsak: "05:56", Gunes: "06:38", Ogle: "12:42", Ikindi: "16:06", Aksam: "18:45", Yatsi: "19:27", YatsiSonu: "20:14" },
            "2026-03-20": { Seher: "05:07", Imsak: "05:54", Gunes: "06:36", Ogle: "12:42", Ikindi: "16:07", Aksam: "18:46", Yatsi: "19:28", YatsiSonu: "20:16" },
            "2026-03-21": { Seher: "05:05", Imsak: "05:53", Gunes: "06:35", Ogle: "12:42", Ikindi: "16:07", Aksam: "18:47", Yatsi: "19:29", YatsiSonu: "20:17" },
            "2026-03-22": { Seher: "05:04", Imsak: "05:51", Gunes: "06:33", Ogle: "12:41", Ikindi: "16:08", Aksam: "18:48", Yatsi: "19:31", YatsiSonu: "20:18" },
            "2026-03-23": { Seher: "05:02", Imsak: "05:49", Gunes: "06:32", Ogle: "12:41", Ikindi: "16:08", Aksam: "18:49", Yatsi: "19:32", YatsiSonu: "20:19" },
            "2026-03-24": { Seher: "05:00", Imsak: "05:48", Gunes: "06:30", Ogle: "12:41", Ikindi: "16:09", Aksam: "18:50", Yatsi: "19:33", YatsiSonu: "20:20" },
            "2026-03-25": { Seher: "04:58", Imsak: "05:46", Gunes: "06:28", Ogle: "12:40", Ikindi: "16:09", Aksam: "18:52", Yatsi: "19:34", YatsiSonu: "20:22" },
            "2026-03-26": { Seher: "04:56", Imsak: "05:44", Gunes: "06:27", Ogle: "12:40", Ikindi: "16:10", Aksam: "18:53", Yatsi: "19:35", YatsiSonu: "20:23" },
            "2026-03-27": { Seher: "04:55", Imsak: "05:43", Gunes: "06:25", Ogle: "12:40", Ikindi: "16:10", Aksam: "18:54", Yatsi: "19:36", YatsiSonu: "20:24" },
            "2026-03-28": { Seher: "04:53", Imsak: "05:41", Gunes: "06:23", Ogle: "12:39", Ikindi: "16:11", Aksam: "18:55", Yatsi: "19:37", YatsiSonu: "20:25" },
            "2026-03-29": { Seher: "04:51", Imsak: "05:39", Gunes: "06:22", Ogle: "12:39", Ikindi: "16:11", Aksam: "18:56", Yatsi: "19:38", YatsiSonu: "20:26" },
            "2026-03-30": { Seher: "04:49", Imsak: "05:38", Gunes: "06:20", Ogle: "12:39", Ikindi: "16:12", Aksam: "18:57", Yatsi: "19:39", YatsiSonu: "20:28" },
            "2026-03-31": { Seher: "04:47", Imsak: "05:36", Gunes: "06:18", Ogle: "12:39", Ikindi: "16:12", Aksam: "18:58", Yatsi: "19:40", YatsiSonu: "20:29" },
        },
        "Adana": {
            "2026-02-01": { Seher: "06:13", Imsak: "06:58", Gunes: "07:40", Ogle: "12:53", Ikindi: "15:42", Aksam: "18:04", Yatsi: "18:46", YatsiSonu: "19:31" },
            "2026-02-02": { Seher: "06:12", Imsak: "06:57", Gunes: "07:39", Ogle: "12:53", Ikindi: "15:43", Aksam: "18:05", Yatsi: "18:47", YatsiSonu: "19:32" },
            "2026-02-03": { Seher: "06:12", Imsak: "06:57", Gunes: "07:38", Ogle: "12:53", Ikindi: "15:44", Aksam: "18:06", Yatsi: "18:48", YatsiSonu: "19:33" },
            "2026-02-04": { Seher: "06:11", Imsak: "06:56", Gunes: "07:38", Ogle: "12:53", Ikindi: "15:45", Aksam: "18:08", Yatsi: "18:49", YatsiSonu: "19:34" },
            "2026-02-05": { Seher: "06:10", Imsak: "06:55", Gunes: "07:37", Ogle: "12:53", Ikindi: "15:46", Aksam: "18:09", Yatsi: "18:50", YatsiSonu: "19:35" },
            "2026-02-06": { Seher: "06:09", Imsak: "06:54", Gunes: "07:36", Ogle: "12:53", Ikindi: "15:46", Aksam: "18:10", Yatsi: "18:51", YatsiSonu: "19:36" },
            "2026-02-07": { Seher: "06:09", Imsak: "06:53", Gunes: "07:35", Ogle: "12:53", Ikindi: "15:47", Aksam: "18:11", Yatsi: "18:52", YatsiSonu: "19:37" },
            "2026-02-08": { Seher: "06:08", Imsak: "06:52", Gunes: "07:34", Ogle: "12:53", Ikindi: "15:48", Aksam: "18:12", Yatsi: "18:53", YatsiSonu: "19:38" },
            "2026-02-09": { Seher: "06:07", Imsak: "06:51", Gunes: "07:33", Ogle: "12:53", Ikindi: "15:49", Aksam: "18:13", Yatsi: "18:54", YatsiSonu: "19:39" },
            "2026-02-10": { Seher: "06:06", Imsak: "06:50", Gunes: "07:32", Ogle: "12:53", Ikindi: "15:50", Aksam: "18:14", Yatsi: "18:55", YatsiSonu: "19:40" },
            "2026-02-11": { Seher: "06:05", Imsak: "06:50", Gunes: "07:31", Ogle: "12:53", Ikindi: "15:51", Aksam: "18:15", Yatsi: "18:56", YatsiSonu: "19:41" },
            "2026-02-12": { Seher: "06:04", Imsak: "06:49", Gunes: "07:30", Ogle: "12:53", Ikindi: "15:51", Aksam: "18:16", Yatsi: "18:57", YatsiSonu: "19:42" },
            "2026-02-13": { Seher: "06:03", Imsak: "06:47", Gunes: "07:29", Ogle: "12:53", Ikindi: "15:52", Aksam: "18:17", Yatsi: "18:58", YatsiSonu: "19:43" },
            "2026-02-14": { Seher: "06:02", Imsak: "06:46", Gunes: "07:28", Ogle: "12:53", Ikindi: "15:53", Aksam: "18:18", Yatsi: "18:59", YatsiSonu: "19:44" },
            "2026-02-15": { Seher: "06:01", Imsak: "06:45", Gunes: "07:26", Ogle: "12:53", Ikindi: "15:54", Aksam: "18:19", Yatsi: "19:00", YatsiSonu: "19:45" },
            "2026-02-16": { Seher: "06:00", Imsak: "06:44", Gunes: "07:25", Ogle: "12:53", Ikindi: "15:55", Aksam: "18:20", Yatsi: "19:01", YatsiSonu: "19:46" },
            "2026-02-17": { Seher: "05:59", Imsak: "06:43", Gunes: "07:24", Ogle: "12:53", Ikindi: "15:55", Aksam: "18:21", Yatsi: "19:02", YatsiSonu: "19:47" },
            "2026-02-18": { Seher: "05:58", Imsak: "06:42", Gunes: "07:23", Ogle: "12:53", Ikindi: "15:56", Aksam: "18:22", Yatsi: "19:03", YatsiSonu: "19:47" },
            "2026-02-19": { Seher: "05:57", Imsak: "06:41", Gunes: "07:22", Ogle: "12:53", Ikindi: "15:57", Aksam: "18:23", Yatsi: "19:04", YatsiSonu: "19:48" },
            "2026-02-20": { Seher: "05:56", Imsak: "06:40", Gunes: "07:20", Ogle: "12:53", Ikindi: "15:58", Aksam: "18:24", Yatsi: "19:05", YatsiSonu: "19:49" },
            "2026-02-21": { Seher: "05:54", Imsak: "06:39", Gunes: "07:19", Ogle: "12:53", Ikindi: "15:58", Aksam: "18:25", Yatsi: "19:06", YatsiSonu: "19:50" },
            "2026-02-22": { Seher: "05:53", Imsak: "06:37", Gunes: "07:18", Ogle: "12:53", Ikindi: "15:59", Aksam: "18:26", Yatsi: "19:07", YatsiSonu: "19:51" },
            "2026-02-23": { Seher: "05:52", Imsak: "06:36", Gunes: "07:17", Ogle: "12:53", Ikindi: "16:00", Aksam: "18:27", Yatsi: "19:08", YatsiSonu: "19:52" },
            "2026-02-24": { Seher: "05:51", Imsak: "06:35", Gunes: "07:15", Ogle: "12:52", Ikindi: "16:00", Aksam: "18:28", Yatsi: "19:09", YatsiSonu: "19:53" },
            "2026-02-25": { Seher: "05:50", Imsak: "06:34", Gunes: "07:14", Ogle: "12:52", Ikindi: "16:01", Aksam: "18:29", Yatsi: "19:10", YatsiSonu: "19:54" },
            "2026-02-26": { Seher: "05:48", Imsak: "06:32", Gunes: "07:13", Ogle: "12:52", Ikindi: "16:02", Aksam: "18:30", Yatsi: "19:11", YatsiSonu: "19:55" },
            "2026-02-27": { Seher: "05:47", Imsak: "06:31", Gunes: "07:12", Ogle: "12:52", Ikindi: "16:02", Aksam: "18:31", Yatsi: "19:12", YatsiSonu: "19:56" },
            "2026-02-28": { Seher: "05:46", Imsak: "06:30", Gunes: "07:10", Ogle: "12:52", Ikindi: "16:03", Aksam: "18:32", Yatsi: "19:13", YatsiSonu: "19:57" },
            "2026-03-01": { Seher: "05:44", Imsak: "06:29", Gunes: "07:09", Ogle: "12:52", Ikindi: "16:04", Aksam: "18:33", Yatsi: "19:14", YatsiSonu: "19:58" },
            "2026-03-02": { Seher: "05:43", Imsak: "06:27", Gunes: "07:07", Ogle: "12:51", Ikindi: "16:04", Aksam: "18:34", Yatsi: "19:15", YatsiSonu: "19:59" },
            "2026-03-03": { Seher: "05:42", Imsak: "06:26", Gunes: "07:06", Ogle: "12:51", Ikindi: "16:05", Aksam: "18:35", Yatsi: "19:16", YatsiSonu: "20:00" },
            "2026-03-04": { Seher: "05:40", Imsak: "06:25", Gunes: "07:05", Ogle: "12:51", Ikindi: "16:05", Aksam: "18:36", Yatsi: "19:17", YatsiSonu: "20:01" },
            "2026-03-05": { Seher: "05:39", Imsak: "06:23", Gunes: "07:03", Ogle: "12:51", Ikindi: "16:06", Aksam: "18:37", Yatsi: "19:17", YatsiSonu: "20:02" },
            "2026-03-06": { Seher: "05:38", Imsak: "06:22", Gunes: "07:02", Ogle: "12:51", Ikindi: "16:07", Aksam: "18:38", Yatsi: "19:18", YatsiSonu: "20:03" },
            "2026-03-07": { Seher: "05:36", Imsak: "06:20", Gunes: "07:00", Ogle: "12:50", Ikindi: "16:07", Aksam: "18:39", Yatsi: "19:19", YatsiSonu: "20:03" },
            "2026-03-08": { Seher: "05:35", Imsak: "06:19", Gunes: "06:59", Ogle: "12:50", Ikindi: "16:08", Aksam: "18:40", Yatsi: "19:20", YatsiSonu: "20:04" },
            "2026-03-09": { Seher: "05:33", Imsak: "06:18", Gunes: "06:58", Ogle: "12:50", Ikindi: "16:08", Aksam: "18:41", Yatsi: "19:21", YatsiSonu: "20:05" },
            "2026-03-10": { Seher: "05:32", Imsak: "06:16", Gunes: "06:56", Ogle: "12:50", Ikindi: "16:09", Aksam: "18:42", Yatsi: "19:22", YatsiSonu: "20:06" },
            "2026-03-11": { Seher: "05:30", Imsak: "06:15", Gunes: "06:55", Ogle: "12:49", Ikindi: "16:09", Aksam: "18:43", Yatsi: "19:23", YatsiSonu: "20:07" },
            "2026-03-12": { Seher: "05:29", Imsak: "06:13", Gunes: "06:53", Ogle: "12:49", Ikindi: "16:10", Aksam: "18:44", Yatsi: "19:24", YatsiSonu: "20:08" },
            "2026-03-13": { Seher: "05:27", Imsak: "06:12", Gunes: "06:52", Ogle: "12:49", Ikindi: "16:10", Aksam: "18:45", Yatsi: "19:25", YatsiSonu: "20:09" },
            "2026-03-14": { Seher: "05:26", Imsak: "06:10", Gunes: "06:50", Ogle: "12:49", Ikindi: "16:11", Aksam: "18:46", Yatsi: "19:26", YatsiSonu: "20:10" },
            "2026-03-15": { Seher: "05:24", Imsak: "06:09", Gunes: "06:49", Ogle: "12:48", Ikindi: "16:11", Aksam: "18:47", Yatsi: "19:27", YatsiSonu: "20:11" },
            "2026-03-16": { Seher: "05:23", Imsak: "06:07", Gunes: "06:47", Ogle: "12:48", Ikindi: "16:11", Aksam: "18:47", Yatsi: "19:28", YatsiSonu: "20:12" },
            "2026-03-17": { Seher: "05:21", Imsak: "06:06", Gunes: "06:46", Ogle: "12:48", Ikindi: "16:12", Aksam: "18:48", Yatsi: "19:28", YatsiSonu: "20:13" },
            "2026-03-18": { Seher: "05:20", Imsak: "06:04", Gunes: "06:44", Ogle: "12:47", Ikindi: "16:12", Aksam: "18:49", Yatsi: "19:29", YatsiSonu: "20:14" },
            "2026-03-19": { Seher: "05:18", Imsak: "06:03", Gunes: "06:43", Ogle: "12:47", Ikindi: "16:13", Aksam: "18:50", Yatsi: "19:30", YatsiSonu: "20:15" },
            "2026-03-20": { Seher: "05:17", Imsak: "06:01", Gunes: "06:42", Ogle: "12:47", Ikindi: "16:13", Aksam: "18:51", Yatsi: "19:31", YatsiSonu: "20:16" },
            "2026-03-21": { Seher: "05:15", Imsak: "06:00", Gunes: "06:40", Ogle: "12:46", Ikindi: "16:13", Aksam: "18:52", Yatsi: "19:32", YatsiSonu: "20:17" },
            "2026-03-22": { Seher: "05:13", Imsak: "05:58", Gunes: "06:39", Ogle: "12:46", Ikindi: "16:14", Aksam: "18:53", Yatsi: "19:33", YatsiSonu: "20:18" },
            "2026-03-23": { Seher: "05:12", Imsak: "05:57", Gunes: "06:37", Ogle: "12:46", Ikindi: "16:14", Aksam: "18:54", Yatsi: "19:34", YatsiSonu: "20:19" },
            "2026-03-24": { Seher: "05:10", Imsak: "05:55", Gunes: "06:36", Ogle: "12:46", Ikindi: "16:14", Aksam: "18:55", Yatsi: "19:35", YatsiSonu: "20:20" },
            "2026-03-25": { Seher: "05:09", Imsak: "05:54", Gunes: "06:34", Ogle: "12:45", Ikindi: "16:15", Aksam: "18:56", Yatsi: "19:36", YatsiSonu: "20:21" },
            "2026-03-26": { Seher: "05:07", Imsak: "05:52", Gunes: "06:33", Ogle: "12:45", Ikindi: "16:15", Aksam: "18:56", Yatsi: "19:37", YatsiSonu: "20:22" },
            "2026-03-27": { Seher: "05:05", Imsak: "05:51", Gunes: "06:31", Ogle: "12:45", Ikindi: "16:15", Aksam: "18:57", Yatsi: "19:38", YatsiSonu: "20:23" },
            "2026-03-28": { Seher: "05:04", Imsak: "05:49", Gunes: "06:30", Ogle: "12:44", Ikindi: "16:16", Aksam: "18:58", Yatsi: "19:39", YatsiSonu: "20:24" },
            "2026-03-29": { Seher: "05:02", Imsak: "05:48", Gunes: "06:28", Ogle: "12:44", Ikindi: "16:16", Aksam: "18:59", Yatsi: "19:40", YatsiSonu: "20:25" },
            "2026-03-30": { Seher: "05:00", Imsak: "05:46", Gunes: "06:27", Ogle: "12:44", Ikindi: "16:16", Aksam: "19:00", Yatsi: "19:40", YatsiSonu: "20:26" },
            "2026-03-31": { Seher: "04:59", Imsak: "05:45", Gunes: "06:25", Ogle: "12:43", Ikindi: "16:17", Aksam: "19:01", Yatsi: "19:41", YatsiSonu: "20:27" },
        }
    };

    // ── Diyanet Takvimi – Embedded Data ──
    const DIYANET_DATA = {
        "Adana": {
            "2026-02-16": { Imsak: "05:59", Gunes: "07:20", Ogle: "12:58", Ikindi: "15:58", Aksam: "18:26", Yatsi: "19:41" },
            "2026-02-17": { Imsak: "05:58", Gunes: "07:18", Ogle: "12:58", Ikindi: "15:59", Aksam: "18:27", Yatsi: "19:42" },
            "2026-02-18": { Imsak: "05:57", Gunes: "07:17", Ogle: "12:58", Ikindi: "16:00", Aksam: "18:28", Yatsi: "19:43" },
            "2026-02-19": { Imsak: "05:56", Gunes: "07:16", Ogle: "12:58", Ikindi: "16:00", Aksam: "18:29", Yatsi: "19:44" },
            "2026-02-20": { Imsak: "05:55", Gunes: "07:15", Ogle: "12:57", Ikindi: "16:01", Aksam: "18:30", Yatsi: "19:45" },
            "2026-02-21": { Imsak: "05:54", Gunes: "07:14", Ogle: "12:57", Ikindi: "16:02", Aksam: "18:31", Yatsi: "19:46" },
            "2026-02-22": { Imsak: "05:53", Gunes: "07:12", Ogle: "12:57", Ikindi: "16:03", Aksam: "18:32", Yatsi: "19:47" },
            "2026-02-23": { Imsak: "05:52", Gunes: "07:11", Ogle: "12:57", Ikindi: "16:03", Aksam: "18:33", Yatsi: "19:48" },
            "2026-02-24": { Imsak: "05:50", Gunes: "07:10", Ogle: "12:57", Ikindi: "16:04", Aksam: "18:34", Yatsi: "19:49" },
            "2026-02-25": { Imsak: "05:49", Gunes: "07:08", Ogle: "12:57", Ikindi: "16:05", Aksam: "18:35", Yatsi: "19:50" },
            "2026-02-26": { Imsak: "05:48", Gunes: "07:07", Ogle: "12:57", Ikindi: "16:05", Aksam: "18:36", Yatsi: "19:50" },
            "2026-02-27": { Imsak: "05:47", Gunes: "07:06", Ogle: "12:56", Ikindi: "16:06", Aksam: "18:37", Yatsi: "19:51" },
            "2026-02-28": { Imsak: "05:45", Gunes: "07:05", Ogle: "12:56", Ikindi: "16:07", Aksam: "18:38", Yatsi: "19:52" },
            "2026-03-01": { Imsak: "05:44", Gunes: "07:03", Ogle: "12:56", Ikindi: "16:07", Aksam: "18:39", Yatsi: "19:53" },
            "2026-03-02": { Imsak: "05:43", Gunes: "07:02", Ogle: "12:56", Ikindi: "16:08", Aksam: "18:40", Yatsi: "19:54" },
            "2026-03-03": { Imsak: "05:41", Gunes: "07:00", Ogle: "12:56", Ikindi: "16:08", Aksam: "18:41", Yatsi: "19:55" },
            "2026-03-04": { Imsak: "05:40", Gunes: "06:59", Ogle: "12:55", Ikindi: "16:09", Aksam: "18:42", Yatsi: "19:56" },
            "2026-03-05": { Imsak: "05:38", Gunes: "06:58", Ogle: "12:55", Ikindi: "16:10", Aksam: "18:43", Yatsi: "19:57" },
            "2026-03-06": { Imsak: "05:37", Gunes: "06:56", Ogle: "12:55", Ikindi: "16:10", Aksam: "18:44", Yatsi: "19:58" },
            "2026-03-07": { Imsak: "05:36", Gunes: "06:55", Ogle: "12:55", Ikindi: "16:11", Aksam: "18:45", Yatsi: "19:59" },
            "2026-03-08": { Imsak: "05:34", Gunes: "06:53", Ogle: "12:55", Ikindi: "16:11", Aksam: "18:46", Yatsi: "20:00" },
            "2026-03-09": { Imsak: "05:33", Gunes: "06:52", Ogle: "12:54", Ikindi: "16:12", Aksam: "18:47", Yatsi: "20:01" },
            "2026-03-10": { Imsak: "05:31", Gunes: "06:51", Ogle: "12:54", Ikindi: "16:12", Aksam: "18:48", Yatsi: "20:02" },
            "2026-03-11": { Imsak: "05:30", Gunes: "06:49", Ogle: "12:54", Ikindi: "16:13", Aksam: "18:49", Yatsi: "20:03" },
            "2026-03-12": { Imsak: "05:28", Gunes: "06:48", Ogle: "12:54", Ikindi: "16:13", Aksam: "18:50", Yatsi: "20:04" },
            "2026-03-13": { Imsak: "05:27", Gunes: "06:46", Ogle: "12:53", Ikindi: "16:14", Aksam: "18:50", Yatsi: "20:05" },
            "2026-03-14": { Imsak: "05:25", Gunes: "06:45", Ogle: "12:53", Ikindi: "16:14", Aksam: "18:51", Yatsi: "20:06" },
            "2026-03-15": { Imsak: "05:24", Gunes: "06:43", Ogle: "12:53", Ikindi: "16:15", Aksam: "18:52", Yatsi: "20:07" },
            "2026-03-16": { Imsak: "05:22", Gunes: "06:42", Ogle: "12:52", Ikindi: "16:15", Aksam: "18:53", Yatsi: "20:08" },
            "2026-03-17": { Imsak: "05:21", Gunes: "06:40", Ogle: "12:52", Ikindi: "16:15", Aksam: "18:54", Yatsi: "20:09" },
            "2026-03-18": { Imsak: "05:19", Gunes: "06:39", Ogle: "12:52", Ikindi: "16:16", Aksam: "18:55", Yatsi: "20:09" },
        },
        "Tokat": {
            "2026-02-16": { Imsak: "05:55", Gunes: "07:19", Ogle: "12:53", Ikindi: "15:48", Aksam: "18:16", Yatsi: "19:35" },
            "2026-02-17": { Imsak: "05:54", Gunes: "07:18", Ogle: "12:53", Ikindi: "15:49", Aksam: "18:18", Yatsi: "19:37" },
            "2026-02-18": { Imsak: "05:53", Gunes: "07:17", Ogle: "12:53", Ikindi: "15:50", Aksam: "18:19", Yatsi: "19:38" },
            "2026-02-19": { Imsak: "05:51", Gunes: "07:15", Ogle: "12:53", Ikindi: "15:51", Aksam: "18:20", Yatsi: "19:39" },
            "2026-02-20": { Imsak: "05:50", Gunes: "07:14", Ogle: "12:53", Ikindi: "15:51", Aksam: "18:21", Yatsi: "19:40" },
            "2026-02-21": { Imsak: "05:49", Gunes: "07:13", Ogle: "12:52", Ikindi: "15:52", Aksam: "18:22", Yatsi: "19:41" },
            "2026-02-22": { Imsak: "05:47", Gunes: "07:11", Ogle: "12:52", Ikindi: "15:53", Aksam: "18:23", Yatsi: "19:42" },
            "2026-02-23": { Imsak: "05:46", Gunes: "07:10", Ogle: "12:52", Ikindi: "15:54", Aksam: "18:25", Yatsi: "19:43" },
            "2026-02-24": { Imsak: "05:45", Gunes: "07:08", Ogle: "12:52", Ikindi: "15:55", Aksam: "18:26", Yatsi: "19:44" },
            "2026-02-25": { Imsak: "05:43", Gunes: "07:07", Ogle: "12:52", Ikindi: "15:56", Aksam: "18:27", Yatsi: "19:45" },
            "2026-02-26": { Imsak: "05:42", Gunes: "07:05", Ogle: "12:52", Ikindi: "15:56", Aksam: "18:28", Yatsi: "19:46" },
            "2026-02-27": { Imsak: "05:41", Gunes: "07:04", Ogle: "12:52", Ikindi: "15:57", Aksam: "18:29", Yatsi: "19:47" },
            "2026-02-28": { Imsak: "05:39", Gunes: "07:02", Ogle: "12:51", Ikindi: "15:58", Aksam: "18:30", Yatsi: "19:48" },
            "2026-03-01": { Imsak: "05:38", Gunes: "07:01", Ogle: "12:51", Ikindi: "15:59", Aksam: "18:31", Yatsi: "19:50" },
            "2026-03-02": { Imsak: "05:36", Gunes: "06:59", Ogle: "12:51", Ikindi: "15:59", Aksam: "18:33", Yatsi: "19:51" },
            "2026-03-03": { Imsak: "05:35", Gunes: "06:58", Ogle: "12:51", Ikindi: "16:00", Aksam: "18:34", Yatsi: "19:52" },
            "2026-03-04": { Imsak: "05:33", Gunes: "06:56", Ogle: "12:51", Ikindi: "16:01", Aksam: "18:35", Yatsi: "19:53" },
            "2026-03-05": { Imsak: "05:32", Gunes: "06:55", Ogle: "12:50", Ikindi: "16:01", Aksam: "18:36", Yatsi: "19:54" },
            "2026-03-06": { Imsak: "05:30", Gunes: "06:53", Ogle: "12:50", Ikindi: "16:02", Aksam: "18:37", Yatsi: "19:55" },
            "2026-03-07": { Imsak: "05:28", Gunes: "06:52", Ogle: "12:50", Ikindi: "16:03", Aksam: "18:38", Yatsi: "19:56" },
            "2026-03-08": { Imsak: "05:27", Gunes: "06:50", Ogle: "12:50", Ikindi: "16:03", Aksam: "18:39", Yatsi: "19:57" },
            "2026-03-09": { Imsak: "05:25", Gunes: "06:49", Ogle: "12:49", Ikindi: "16:04", Aksam: "18:40", Yatsi: "19:58" },
            "2026-03-10": { Imsak: "05:24", Gunes: "06:47", Ogle: "12:49", Ikindi: "16:05", Aksam: "18:41", Yatsi: "19:59" },
            "2026-03-11": { Imsak: "05:22", Gunes: "06:45", Ogle: "12:49", Ikindi: "16:05", Aksam: "18:42", Yatsi: "20:01" },
            "2026-03-12": { Imsak: "05:20", Gunes: "06:44", Ogle: "12:49", Ikindi: "16:06", Aksam: "18:43", Yatsi: "20:02" },
            "2026-03-13": { Imsak: "05:19", Gunes: "06:42", Ogle: "12:48", Ikindi: "16:07", Aksam: "18:45", Yatsi: "20:03" },
            "2026-03-14": { Imsak: "05:17", Gunes: "06:41", Ogle: "12:48", Ikindi: "16:07", Aksam: "18:46", Yatsi: "20:04" },
            "2026-03-15": { Imsak: "05:15", Gunes: "06:39", Ogle: "12:48", Ikindi: "16:08", Aksam: "18:47", Yatsi: "20:05" },
            "2026-03-16": { Imsak: "05:14", Gunes: "06:37", Ogle: "12:48", Ikindi: "16:08", Aksam: "18:48", Yatsi: "20:06" },
            "2026-03-17": { Imsak: "05:12", Gunes: "06:36", Ogle: "12:47", Ikindi: "16:09", Aksam: "18:49", Yatsi: "20:07" },
            "2026-03-18": { Imsak: "05:10", Gunes: "06:34", Ogle: "12:47", Ikindi: "16:09", Aksam: "18:50", Yatsi: "20:08" },
        }
    };

    // ── Helpers ──

    function formatDateForLookup(date) {
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        const dd = String(date.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
    }

    function parseTimeToDate(timeStr, referenceDate) {
        const clean = timeStr.replace(/\s*\(.*\)/, "").trim();
        const [hours, minutes] = clean.split(":").map(Number);

        const d = new Date(referenceDate);
        d.setHours(hours, minutes, 0, 0);
        return d;
    }

    function pad(n) {
        return String(n).padStart(2, "0");
    }

    function formatCountdown(ms) {
        if (ms <= 0) return "00:00:00";

        const totalSeconds = Math.floor(ms / 1000);
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;

        return `${pad(h)}:${pad(m)}:${pad(s)}`;
    }

    function formatDisplayDate(date) {
        return date.toLocaleDateString("tr-TR", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    }

    // ── Süleymaniye Lookup ──

    function getSuleymaniyeTimings(date, city) {
        const dateKey = formatDateForLookup(date);
        const cityData = SULEYMANIYE_DATA[city];

        if (!cityData || !cityData[dateKey]) {
            throw new Error(`${city} için ${dateKey} tarihli Süleymaniye verisi bulunamadı.`);
        }

        const t = cityData[dateKey];

        return {
            Seher: t.Seher,
            Imsak: t.Imsak,
            Sunrise: t.Gunes,
            Dhuhr: t.Ogle,
            Asr: t.Ikindi,
            Maghrib: t.Aksam,
            Isha: t.Yatsi,
            IshaSonu: t.YatsiSonu,
            _source: "suleymaniye",
        };
    }

    // ── Diyanet Lookup ──

    function getDiyanetTimings(date, city) {
        const dateKey = formatDateForLookup(date);
        const cityData = DIYANET_DATA[city];

        if (!cityData || !cityData[dateKey]) {
            throw new Error(`${city} için ${dateKey} tarihli Diyanet verisi bulunamadı.`);
        }

        const t = cityData[dateKey];

        return {
            Imsak: t.Imsak,
            Sunrise: t.Gunes,
            Dhuhr: t.Ogle,
            Asr: t.Ikindi,
            Maghrib: t.Aksam,
            Isha: t.Yatsi,
            _source: "diyanet",
        };
    }

    // ── Load Timings (unified) ──

    function loadTimings() {
        const today = new Date();
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (currentCalendar === "suleymaniye") {
            todayTimings = getSuleymaniyeTimings(today, currentCity);
            tomorrowTimings = getSuleymaniyeTimings(tomorrow, currentCity);
        } else {
            todayTimings = getDiyanetTimings(today, currentCity);
            tomorrowTimings = getDiyanetTimings(tomorrow, currentCity);
        }
    }

    // ── Prayer Times Display ──

    /**
     * Render prayer times below the countdown.
     * Includes sublabels and hover tooltips for each time.
     */
    function renderPrayerTimes() {
        if (!todayTimings) return;

        const now = new Date();
        const today = new Date();
        const isSuleymaniye = todayTimings._source === "suleymaniye";

        // Build list of prayer times to display
        // Each item: { label, sublabel, tooltip, time }
        const times = [];

        if (isSuleymaniye) {
            times.push({
                label: "Sahur",
                sublabel: "Sahura Kalkış",
                tooltip: "Fecr-i Kâzib — Sahur için\nkalkılacak en geç vakit",
                time: todayTimings.Seher,
            });
            times.push({
                label: "İmsak",
                sublabel: "Oruç Başlangıcı",
                tooltip: "Sabah namazı vakti girer,\noruç bu saatte başlar",
                time: todayTimings.Imsak,
            });
            times.push({
                label: "Güneş",
                sublabel: "Güneş Doğuşu",
                tooltip: "Sabah namazı vakti biter,\ngüneş doğar",
                time: todayTimings.Sunrise,
            });
            times.push({
                label: "Öğle",
                sublabel: "Öğle Namazı",
                tooltip: "Öğle namazı vakti",
                time: todayTimings.Dhuhr,
            });
            times.push({
                label: "İkindi",
                sublabel: "İkindi Namazı",
                tooltip: "İkindi namazı vakti",
                time: todayTimings.Asr,
            });
            times.push({
                label: "İftar",
                sublabel: "Akşam / İftar",
                tooltip: "Güneş batar, oruç açılır,\nakşam namazı vakti girer",
                time: todayTimings.Maghrib,
            });
            times.push({
                label: "Yatsı",
                sublabel: "Yatsı Namazı",
                tooltip: "Yatsı namazı vakti",
                time: todayTimings.Isha,
            });
        } else {
            times.push({
                label: "İmsak",
                sublabel: "Oruç Başlangıcı",
                tooltip: "Sabah namazı vakti girer,\noruç bu saatte başlar",
                time: todayTimings.Imsak,
            });
            times.push({
                label: "Güneş",
                sublabel: "Güneş Doğuşu",
                tooltip: "Sabah namazı vakti biter,\ngüneş doğar",
                time: todayTimings.Sunrise,
            });
            times.push({
                label: "Öğle",
                sublabel: "Öğle Namazı",
                tooltip: "Öğle namazı vakti",
                time: todayTimings.Dhuhr,
            });
            times.push({
                label: "İkindi",
                sublabel: "İkindi Namazı",
                tooltip: "İkindi namazı vakti",
                time: todayTimings.Asr,
            });
            times.push({
                label: "İftar",
                sublabel: "Akşam / İftar",
                tooltip: "Güneş batar, oruç açılır,\nakşam namazı vakti girer",
                time: todayTimings.Maghrib,
            });
            times.push({
                label: "Yatsı",
                sublabel: "Yatsı Namazı",
                tooltip: "Yatsı namazı vakti",
                time: todayTimings.Isha,
            });
        }

        // Determine active period: find the last prayer time that has passed
        let activeIndex = -1;
        for (let i = times.length - 1; i >= 0; i--) {
            const prayerDate = parseTimeToDate(times[i].time, today);
            if (now >= prayerDate) {
                activeIndex = i;
                break;
            }
        }

        // Clean time strings (remove TRT suffix etc.)
        const cleanTime = (t) => t.replace(/\s*\(.*\)/, "").trim();

        // Escape tooltip newlines for HTML
        const tooltipHtml = (text) => text.replace(/\n/g, "<br>");

        // Render
        prayerTimesEl.innerHTML = times.map((item, idx) => `
            <div class="prayer-time-item${idx === activeIndex ? " active" : ""}">
                <span class="tooltip">${tooltipHtml(item.tooltip)}</span>
                <span class="time-label">${item.label}</span>
                <span class="time-sublabel">${item.sublabel}</span>
                <span class="time-value">${cleanTime(item.time)}</span>
            </div>
        `).join("");
    }

    // ── Core Logic ──

    function getTarget() {
        const now = new Date();
        const today = new Date();

        const imsak = parseTimeToDate(todayTimings.Imsak, today);
        const maghrib = parseTimeToDate(todayTimings.Maghrib, today);

        if (now < imsak) {
            return { target: imsak, label: "SAHURA KALAN" };
        }

        if (now < maghrib) {
            return { target: maghrib, label: "İFTARA KALAN" };
        }

        // After Maghrib → tomorrow's Imsak
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowImsak = parseTimeToDate(tomorrowTimings.Imsak, tomorrow);

        return { target: tomorrowImsak, label: "SAHURA KALAN" };
    }

    function tick() {
        try {
            const { target, label } = getTarget();
            const now = new Date();
            const remaining = target.getTime() - now.getTime();

            if (remaining <= 0) {
                init();
                return;
            }

            countdownEl.textContent = formatCountdown(remaining);
            labelEl.textContent = label;
        } catch (err) {
            console.error("Tick error:", err);
        }
    }

    // ── UI State ──

    function showError(message) {
        countdownContainer.style.display = "none";
        errorEl.style.display = "block";
        errorMsgEl.textContent = message || "Namaz vakitleri yüklenirken bir hata oluştu.";
        document.body.classList.remove("loading");
    }

    function showCountdown() {
        errorEl.style.display = "none";
        countdownContainer.style.display = "block";
        document.body.classList.remove("loading");
    }

    // ── Init ──

    function init() {
        if (tickInterval) {
            clearInterval(tickInterval);
            tickInterval = null;
        }

        document.body.classList.add("loading");
        countdownEl.textContent = "--:--:--";
        labelEl.textContent = "YÜKLENİYOR...";
        prayerTimesEl.innerHTML = "";

        try {
            loadTimings();
            showCountdown();

            const calendarLabel = currentCalendar === "suleymaniye" ? "Süleymaniye" : "Diyanet";
            dateInfoEl.textContent = formatDisplayDate(new Date()) + "  •  " + currentCity + "  •  " + calendarLabel;

            if (currentCalendar === "suleymaniye") {
                calendarDescEl.textContent = "Güneşin hareketlerine göre gözlem yapılarak belirlenen namaz vakitleridir. Ufuktaki gerçek aydınlanma ve kararma anları esas alınır.";
            } else {
                calendarDescEl.textContent = "Diyanet İşleri Başkanlığı'nın belirlediği resmi namaz vakitleridir. Standart astronomik hesaplamalar esas alınır.";
            }

            renderPrayerTimes();
            tick();
            tickInterval = setInterval(tick, 1000);
        } catch (err) {
            console.error("Init error:", err);
            showError(err.message);
        }
    }

    // ── Events ──

    citySelect.addEventListener("change", () => {
        currentCity = citySelect.value;
        localStorage.setItem("iftarVakti_city", currentCity);
        init();
    });

    calendarSelect.addEventListener("change", () => {
        currentCalendar = calendarSelect.value;
        localStorage.setItem("iftarVakti_calendar", currentCalendar);
        init();
    });

    retryBtn.addEventListener("click", () => init());

    // Restore saved preferences
    const savedCity = localStorage.getItem("iftarVakti_city");
    if (savedCity && (savedCity === "Adana" || savedCity === "Tokat")) {
        currentCity = savedCity;
        citySelect.value = savedCity;
    }

    const savedCalendar = localStorage.getItem("iftarVakti_calendar");
    if (savedCalendar && (savedCalendar === "diyanet" || savedCalendar === "suleymaniye")) {
        currentCalendar = savedCalendar;
        calendarSelect.value = savedCalendar;
    }

    // Kick off
    init();
})();
