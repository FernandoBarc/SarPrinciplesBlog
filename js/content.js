/* All page text, LaTeX source strings, and reference URLs live here.
   The page is built from this data at load time: content is data, not markup. */
"use strict";

const CONTENT = {
  site: {
    title: "SAR Processing Explained",
    subtitle: "From raw echoes to a focused image, the range-Doppler processing chain."
  },

  hero: {
    paragraphs: [
      "The radar transmits pulses, records their echoes, and repeats at a fixed interval called the <strong>PRI</strong> (Pulse Repetition Interval). The decoded data is a two-dimensional grid of complex numbers:",
    ],
    bullets: [
      "Each <strong>row</strong> is one radar pulse; rows advance in <strong>slow time</strong> (azimuth time) as the satellite moves along its orbit.",
      "Each <strong>column</strong> is one sample within an echo; columns advance in <strong>fast time</strong>, and delay maps to <strong>slant range</strong>: \\(R = c\\,t/2\\), where \\(c\\) is the speed of light and the factor 2 accounts for the round trip.",
      "Each sample is a complex number \\(I + jQ\\): <strong>I</strong> (in-phase) and <strong>Q</strong> (quadrature) record both amplitude and phase."
    ],
    analogy: "Imagine standing in a dark canyon, clapping once per second and recording one second of audio after each clap. No single recording shows the canyon sharply; SAR processing combines all the recordings until each wall appears as one sharp, bright spot. A point on the ground scatters energy into hundreds of pulses and thousands of samples; focusing gathers that energy back into one place.",
    chainIntro: "Overview of the chain (the Range-Doppler Algorithm, RDA):",
    chain: [
      "Stage 0: raw echo matrix",
      "Step 1: range compression",
      "Step 2: RCMC",
      "Step 3: azimuth compression",
      "Step 4: detect, multilook, geocode",
      "Focused SAR image"
    ]
  },

  sections: [
    {
      id: "stage-0",
      nav: "Stage 0",
      kicker: "The starting point",
      title: "Stage 0: The raw echo matrix",
      animation: "matrix",
      caption: "A single target's energy is smeared across the raw matrix.",
      why: "The decoded Level-0 data is unfocused: a point on the ground scatters energy into not one pixel but hundreds of consecutive pulses and thousands of consecutive range samples. No single recording shows the scene sharply.",
      how: "The matrix is organized as pulses (rows) by range samples (columns). The range sampling rate and the timing gate are known from the packet metadata, so every column maps to a known slant range \\(R = c\\,t/2\\).",
      principle: "Slow time is along-track position, fast time is distance. Each complex sample \\(I + jQ\\) preserves the phase of the echo, and it is exactly this phase that focusing later exploits.",
      analogy: "Standing in a dark canyon and clapping once per second, you hold the raw material for a picture, but no picture yet: each recording is a smear of every wall. Focusing combines all recordings so each wall appears as one sharp, bright spot."
    },
    {
      id: "step-1",
      nav: "Step 1",
      kicker: "Range compression",
      title: "Step 1: Range compression",
      animation: "chirp",
      caption: "The long chirp echo snaps into a single sharp spike when the replica aligns with it.",
      why: "A radar pulse must carry enough energy to travel hundreds of kilometres and return detectably, so it must be long. But a plain long pulse would blur every target over tens of kilometres of slant range. Sentinel-1 therefore transmits a <strong>chirp</strong>: a pulse whose frequency rises linearly over the pulse duration (Linear Frequency Modulation, LFM). A long pulse can carry a large <strong>bandwidth</strong> \\(B\\), and bandwidth is what sets resolution.",
      how: "Each row of the echo matrix is correlated with a replica of the transmitted chirp. This is the <strong>matched filter</strong>, the linear filter that maximizes the signal-to-noise ratio for a known signal in noise. In practice the operation runs through the <strong>FFT</strong>, because convolution in time equals multiplication in frequency: transform the row, multiply by the conjugate of the chirp spectrum, transform back.",
      principle: "The compressed pulse has a width inversely proportional to bandwidth, so slant-range resolution is independent of pulse length. The product of bandwidth and pulse duration is the <strong>time-bandwidth product</strong>: energy from duration, resolution from bandwidth.",
      analogy: "The transmitted pulse is a slide-whistle swoosh; every target returns the same swoosh, delayed by its distance, and all the swooshes overlap into a blur. Correlation is like sliding a key along a row of keyholes: where the key fits one keyhole exactly, the long swoosh snaps into a single sharp click at the target position.",
      formulas: [
        { tex: "s(t) = \\mathrm{rect}\\!\\left(\\frac{t}{T_p}\\right) e^{\\,j\\pi K t^2}", note: "Transmitted chirp: \\(T_p\\) pulse duration, \\(K\\) chirp rate in Hz/s, bandwidth \\(B = |K|\\,T_p\\)." },
        { tex: "\\delta_r = \\frac{c}{2B}", note: "Slant-range resolution depends only on bandwidth, not on pulse length." }
      ]
    },
    {
      id: "step-2",
      nav: "Step 2",
      kicker: "Range cell migration correction",
      title: "Step 2: Range cell migration correction (RCMC)",
      animation: "rcmc",
      caption: "Curved tracks are straightened so each target lies in one range cell.",
      toggleLabel: "Apply RCMC",
      why: "As the satellite flies from position A toward position B, its distance to a fixed ground target follows a hyperbola: far, then near, then far again. The target's energy traces a curved trajectory across the echo matrix, drifting across range columns as the rows advance. This is <strong>range cell migration</strong>: a mostly linear drift called <strong>range walk</strong> (tied to the Doppler centroid, the mean Doppler frequency, which is rarely exactly zero) plus a quadratic <strong>range curvature</strong>. Step 3 works column by column, so the curve must be straightened first.",
      how: "In the range-Doppler domain, after an azimuth FFT, each Doppler frequency corresponds to a known migration curve that depends only on the range column. The data are shifted by an integer number of samples for free, and fractional shifts use sinc interpolation. The hyperbola parameters come from the orbit state vectors: \\(R_0\\) from the packet timing, \\(v_{\\mathrm{eff}}\\) from the reconstructed ephemeris.",
      principle: "The slant-range history is \\(R(\\eta)\\), with \\(\\eta\\) the slow time from closest approach, \\(R_0\\) the closest-approach slant range, and \\(v_{\\mathrm{eff}}\\) the effective beam velocity over the ground (about 7.5 km/s for Sentinel-1).",
      analogy: "You are filming a runner who crosses the field diagonally while you pan the camera to follow her. Before you can stack the frames into one sharp portrait, every frame must be shifted so she stands still at the centre. RCMC is image stabilization along the range axis, applied to every target in the scene simultaneously.",
      formulas: [
        { tex: "R(\\eta) = \\sqrt{R_0^2 + v_{\\mathrm{eff}}^2\\,\\eta^2}", note: "The range history of a fixed target is a hyperbola in slow time." },
        { tex: "\\Delta n = \\frac{R(\\eta) - R_0}{c / (2 f_s)}", note: "Migration expressed in samples, with \\(f_s\\) the range sampling rate." }
      ]
    },
    {
      id: "step-3",
      nav: "Step 3",
      kicker: "Azimuth compression",
      title: "Step 3: Azimuth compression",
      animation: "aperture",
      caption: "The Doppler sweep and the synthetic aperture: the target snaps into focus as the satellite passes.",
      why: "A real-aperture radar's along-track resolution is limited by its antenna beamwidth. SAR's central insight is that each target's phase history encodes its position: as the satellite approaches, passes, and recedes, the echo experiences a <strong>Doppler shift</strong>, rising in frequency during approach and falling after, exactly like the falling pitch of a passing ambulance siren. This Doppler sweep is again a linear chirp, but in slow time: the <strong>azimuth chirp</strong>.",
      how: "Azimuth compression is a second matched filtering, this time along the columns: FFT each column, multiply by the conjugate of the azimuth reference, inverse FFT. The reference depends on \\(R_0\\) and \\(v_{\\mathrm{eff}}\\), so every range column is filtered with a slightly different reference computed from the orbit state vectors.",
      principle: "The Doppler bandwidth while the target remains in the beam depends only on the effective velocity and the antenna length \\(L\\) (about 12.3 m for Sentinel-1). Azimuth resolution is therefore half the antenna length, independent of range and velocity: a satellite at 700 km altitude resolves metres in azimuth with a 12-metre antenna. <strong>TOPSAR note:</strong> Sentinel-1's Interferometric Wide swath mode steers its beam between bursts over three subswaths, shortening each target's illumination and degrading azimuth resolution to roughly 20 m in exchange for wide, uniform coverage; the processing chain stays the same, with per-burst bookkeeping added.",
      analogy: "Every pulse position is one shard of a giant lens. A single shard cannot focus, but from the geometry you know exactly how each shard delays the wave passing through it. Azimuth compression assembles all the shards, phases aligned per direction, into one synthetic lens kilometres long. The aperture never existed as hardware, only as the recorded history of one small antenna's positions, which is why it is called synthetic.",
      formulas: [
        { tex: "f_D(\\eta) = -\\frac{2}{\\lambda}\\,\\frac{dR}{d\\eta} \\approx -\\frac{2\\,v_{\\mathrm{eff}}^2}{\\lambda\\,R_0}\\,\\eta", note: "Doppler frequency sweep; \\(\\lambda\\) is the wavelength (about 5.55 cm for Sentinel-1 C-band at 5.405 GHz)." },
        { tex: "B_D \\approx \\frac{2\\,v_{\\mathrm{eff}}}{L}", note: "Doppler bandwidth while the target is in the beam." },
        { tex: "\\delta_a = \\frac{v_{\\mathrm{eff}}}{B_D} = \\frac{L}{2}", note: "Azimuth resolution equals half the antenna length." },
        { tex: "K_a = -\\frac{2\\,v_{\\mathrm{eff}}^2}{\\lambda\\,R_0}", note: "Azimuth chirp rate." }
      ]
    },
    {
      id: "step-4",
      nav: "Step 4",
      kicker: "Detection, multilooking, geocoding",
      title: "Step 4: Detection, multilooking, and geocoding",
      animation: "speckle",
      caption: "Multilooking trades resolution for speckle reduction.",
      sliderLabel: "Number of looks",
      why: "The focused image is complex: an <strong>SLC</strong> (Single Look Complex) image that retains phase. <strong>Detection</strong> converts each pixel to intensity, \\(|I + jQ|^2\\), which is the familiar bright SAR picture. Because the radar is coherent, the many scatterers inside each resolution cell interfere constructively or destructively at random, producing a granular <strong>speckle</strong> texture on otherwise uniform ground. Speckle is not sensor noise; it is the image of the scene's own micro-geometry.",
      how: "<strong>Multilooking</strong> reduces speckle by splitting the Doppler bandwidth into slices, focusing each slice into its own coarser-resolution image, and averaging the intensities, like averaging several photographs to suppress noise, at the price of coarser resolution. <strong>Geocoding</strong> finally maps the slant-range and azimuth coordinates onto a map projection, using the orbit and a height model, producing the familiar gridded products.",
      principle: "Detection discards phase and keeps energy; multilooking averages independent looks; geocoding turns radar coordinates into map coordinates. The result is the gridded SAR image used downstream.",
      analogy: "Speckle is the graininess of laser light on a wall, versus the smooth illumination of a light bulb. Multilooking is like stacking several independent photographs of the same scene and averaging them: the random grain cancels, the scene remains."
    }
  ],

  worked: {
    title: "Worked numbers for Sentinel-1",
    intro: "Representative values (stripmap-style computation, for clarity):",
    table: {
      headers: ["Quantity", "Value", "Result"],
      rows: [
        ["Radar frequency", "5.405 GHz", "wavelength \\(\\lambda \\approx 5.55\\) cm"],
        ["Range bandwidth (IW)", "42.8 MHz", "slant-range resolution \\(\\delta_r \\approx 3.5\\) m; about 5 to 7 m on the ground after dividing by the sine of the incidence angle (35 to 45 degrees)"],
        ["Effective beam velocity", "about 7.5 km/s", "consistent with a PRF of roughly 1 to 1.7 kHz"],
        ["Antenna length \\(L\\)", "12.3 m", "Doppler bandwidth \\(B_D \\approx 1.2\\) kHz"],
        ["Azimuth resolution", "\\(\\delta_a = L/2\\)", "about 6 m in stripmap; about 20 m in IW TOPS mode"]
      ]
    },
    chart: {
      title: "Resolution at a glance (metres)",
      bars: [
        { label: "Slant range (IW)", value: 3.5, display: "3.5 m" },
        { label: "Azimuth (stripmap)", value: 6, display: "6 m" },
        { label: "Azimuth (IW TOPS)", value: 20, display: "20 m" }
      ],
      max: 20
    }
  },

  inputs: {
    title: "Where the inputs come from",
    intro: "Every parameter used in the processing chain is already present in the decoded Level-0 metadata:",
    items: [
      { term: "Chirp replica for range compression", source: "transmitted pulse fields (pulse length, chirp start frequency, chirp ramp rate) from the packet secondary header." },
      { term: "Range sampling rate, PRI and PRF", source: "the range decimation setting and the timing fields; the sampling window start and length define the slant-range gate." },
      { term: "Effective velocity and closest-approach range for RCMC and azimuth compression", source: "orbit state vectors reconstructed from the sub-commutated ancillary data." }
    ],
    outro: "The decoder hands the SAR processor exactly what it needs; the focusing stage consumes no information the Level-0 file does not already carry."
  },

  references: {
    title: "References and further reading",
    links: [
      { label: "Moreira et al., \"A tutorial on synthetic aperture radar,\" IEEE Geoscience and Remote Sensing Magazine, 2013 (freely available PDF from DLR)", url: "https://elib.dlr.de/82313/1/SAR-Tutorial-March-2013.pdf" },
      { label: "Cumming and Wong, \"Digital Processing of Synthetic Aperture Radar Data: Algorithms and Implementation,\" Artech House, 2005 (standard reference for the range-Doppler algorithm)", url: null },
      { label: "Gens, \"SAR Training Processor\" manual, Alaska Satellite Facility", url: "https://asf.alaska.edu/wp-content/uploads/2019/03/stp_manual.pdf" },
      { label: "Nicoll, \"SAR Processing\" course notes", url: "https://rudigens.github.io/geos639/sar_processing.pdf" },
      { label: "Capella Space, \"SAR 101: An Introduction to Synthetic Aperture Radar\"", url: "https://www.capellaspace.com/resources/sar-101-an-introduction-to-synthetic-aperture-radar" },
      { label: "The DownLinQ (Iceye), \"SAR 101: An Introduction to Synthetic Aperture Radar\"", url: "https://medium.com/the-downlinq/sar-101-an-introduction-to-synthetic-aperture-radar-2f0b6246c4a0" },
      { label: "sentinel1decoder demonstration notebook (decoding Level-0 data and forming an image)", url: "https://github.com/Rich-Hall/sentinel1Level0DecodingDemo" },
      { label: "Copernicus Sentinel-1 mission overview", url: "https://sentinels.copernicus.eu/web/sentinel/missions/sentinel-1" }
    ]
  }
};

if (typeof module !== "undefined" && module.exports) { module.exports = CONTENT; }
