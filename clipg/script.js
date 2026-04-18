const analyzeBtn = document.getElementById("analyzeBtn");
const audioFile = document.getElementById("audioFile");
const resultCard = document.getElementById("resultCard");

const filenameEl = document.getElementById("filename");
const durationEl = document.getElementById("duration");
const sampleRateEl = document.getElementById("sampleRate");
const channelsEl = document.getElementById("channels");
const peakEl = document.getElementById("peak");
const rmsEl = document.getElementById("rms");
const clippingEl = document.getElementById("clipping");
const clipCountEl = document.getElementById("clipCount");
const verdictEl = document.getElementById("verdict");
const noteEl = document.getElementById("note");

analyzeBtn.addEventListener("click", async () => {
  const file = audioFile.files[0];

  if (!file) {
    alert("请先选择一个 WAV 文件");
    return;
  }

  if (!file.name.toLowerCase().endsWith(".wav")) {
    alert("当前版本只支持 WAV 文件");
    return;
  }

  analyzeBtn.textContent = "Analyzing...";
  analyzeBtn.disabled = true;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    const duration = audioBuffer.duration;
    const sampleRate = audioBuffer.sampleRate;
    const channels = audioBuffer.numberOfChannels;

    let peak = 0;
    let sumSquares = 0;
    let totalSamples = 0;
    let clipCount = 0;

    for (let ch = 0; ch < channels; ch++) {
      const channelData = audioBuffer.getChannelData(ch);

      for (let i = 0; i < channelData.length; i++) {
        const sample = channelData[i];
        const absValue = Math.abs(sample);

        if (absValue > peak) {
          peak = absValue;
        }

        sumSquares += sample * sample;
        totalSamples++;

        if (absValue >= 0.999) {
          clipCount++;
        }
      }
    }

    const rms = Math.sqrt(sumSquares / totalSamples);

    let clippingText = "未发现明显爆音";
    let verdict = "正常";
    let note = "音频峰值处于相对安全范围。";

    if (clipCount > 0 || peak >= 0.999) {
      clippingText = "疑似爆音 / 削波";
      verdict = "疑似爆音";
      note = "检测到峰值接近或达到上限，建议降低输出电平或 limiter 增益。";
    } else if (peak < 0.3) {
      verdict = "整体偏小";
      note = "音频峰值较低，整体听感可能偏小。";
    } else if (peak > 0.95) {
      verdict = "偏大";
      note = "音频已经非常接近上限，建议留一点 headroom。";
    }

    filenameEl.textContent = file.name;
    durationEl.textContent = `${duration.toFixed(2)} 秒`;
    sampleRateEl.textContent = `${sampleRate} Hz`;
    channelsEl.textContent = channels;
    peakEl.textContent = peak.toFixed(4);
    rmsEl.textContent = rms.toFixed(4);
    clippingEl.textContent = clippingText;
    clipCountEl.textContent = clipCount;
    verdictEl.textContent = verdict;
    noteEl.textContent = note;

    resultCard.classList.remove("hidden");

    await audioContext.close();
  } catch (error) {
    console.error(error);
    alert("分析失败。请确认这是有效的 WAV 文件。");
  } finally {
    analyzeBtn.textContent = "Analyze";
    analyzeBtn.disabled = false;
  }
});