/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/poles/kit.js ---- */
/** Shared by the parts of poles.js. */
JB.module('pg.earthAxis.parts.PolesKit', () => {
  const FROM = 1590;
  const TO = 2025;
  const series = (name, lat, lng) => Object.freeze({ name, from: FROM, to: TO, step: 1, lat: Object.freeze(lat), lng: Object.freeze(lng) });

  return { FROM, TO, series };
});

/* ---- js/data/poles/north.js ---- */
/** North magnetic pole, one sample per year. */
JB.module('pg.earthAxis.parts.PolesNorth', (JB) => {
  const { series } = JB.require('pg.earthAxis.parts.PolesKit');

  const NORTH = series('North magnetic (dip) pole', [
    73.923, 74.059, 74.204, 74.345, 74.477, 74.604, 74.73, 74.853, 74.974, 75.092, 75.207, 75.32,
    75.43, 75.538, 75.644, 75.747, 75.849, 75.947, 76.044, 76.138, 76.228, 76.315, 76.399, 76.48,
    76.556, 76.627, 76.693, 76.753, 76.808, 76.856, 76.898, 76.934, 76.966, 76.993, 77.016, 77.036,
    77.051, 77.063, 77.072, 77.078, 77.083, 77.085, 77.086, 77.085, 77.083, 77.077, 77.071, 77.064,
    77.053, 77.039, 77.024, 77.005, 76.984, 76.958, 76.931, 76.899, 76.865, 76.829, 76.79, 76.75,
    76.708, 76.666, 76.622, 76.578, 76.535, 76.491, 76.447, 76.405, 76.362, 76.321, 76.28, 76.238,
    76.196, 76.154, 76.11, 76.066, 76.02, 75.974, 75.926, 75.879, 75.831, 75.783, 75.734, 75.685,
    75.639, 75.591, 75.546, 75.503, 75.46, 75.42, 75.382, 75.345, 75.309, 75.274, 75.239, 75.204,
    75.168, 75.131, 75.092, 75.052, 75.011, 74.969, 74.927, 74.883, 74.84, 74.796, 74.752, 74.709,
    74.666, 74.625, 74.582, 74.541, 74.499, 74.458, 74.416, 74.374, 74.33, 74.284, 74.235, 74.183,
    74.129, 74.072, 74.013, 73.952, 73.89, 73.826, 73.76, 73.694, 73.628, 73.562, 73.499, 73.438,
    73.381, 73.327, 73.28, 73.24, 73.208, 73.182, 73.164, 73.152, 73.148, 73.149, 73.157, 73.171,
    73.193, 73.22, 73.251, 73.289, 73.328, 73.37, 73.413, 73.456, 73.5, 73.542, 73.585, 73.628,
    73.67, 73.712, 73.755, 73.799, 73.844, 73.889, 73.933, 73.978, 74.02, 74.057, 74.09, 74.115,
    74.135, 74.146, 74.15, 74.148, 74.138, 74.121, 74.098, 74.069, 74.032, 73.987, 73.939, 73.885,
    73.828, 73.769, 73.706, 73.64, 73.572, 73.501, 73.429, 73.357, 73.281, 73.203, 73.12, 73.035,
    72.945, 72.85, 72.753, 72.649, 72.542, 72.433, 72.326, 72.223, 72.127, 72.04, 71.96, 71.89,
    71.825, 71.767, 71.712, 71.662, 71.615, 71.574, 71.534, 71.495, 71.457, 71.417, 71.375, 71.331,
    71.284, 71.235, 71.185, 71.134, 71.082, 71.032, 70.983, 70.938, 70.897, 70.859, 70.825, 70.795,
    70.768, 70.744, 70.722, 70.699, 70.677, 70.653, 70.627, 70.602, 70.579, 70.557, 70.533, 70.504,
    70.464, 70.411, 70.346, 70.271, 70.189, 70.105, 70.021, 69.936, 69.848, 69.761, 69.681, 69.615,
    69.56, 69.51, 69.463, 69.42, 69.379, 69.341, 69.311, 69.288, 69.271, 69.259, 69.249, 69.24,
    69.23, 69.219, 69.205, 69.192, 69.18, 69.174, 69.178, 69.196, 69.225, 69.259, 69.296, 69.336,
    69.375, 69.414, 69.455, 69.496, 69.536, 69.575, 69.615, 69.659, 69.708, 69.76, 69.812, 69.863,
    69.914, 69.964, 70.013, 70.061, 70.111, 70.163, 70.218, 70.276, 70.335, 70.394, 70.448, 70.497,
    70.546, 70.584, 70.6, 70.592, 70.564, 70.525, 70.483, 70.449, 70.43, 70.433, 70.46, 70.499,
    70.539, 70.578, 70.618, 70.657, 70.683, 70.708, 70.734, 70.76, 70.785, 70.834, 70.883, 70.931,
    70.981, 71.03, 71.091, 71.152, 71.214, 71.275, 71.337, 71.426, 71.516, 71.606, 71.696, 71.786,
    71.881, 71.977, 72.073, 72.17, 72.268, 72.371, 72.475, 72.58, 72.687, 72.796, 72.894, 72.993,
    73.093, 73.195, 73.299, 73.421, 73.544, 73.67, 73.797, 73.926, 74.066, 74.208, 74.35, 74.494,
    74.638, 74.741, 74.848, 74.957, 75.069, 75.184, 75.208, 75.232, 75.255, 75.278, 75.301, 75.364,
    75.429, 75.494, 75.56, 75.626, 75.677, 75.728, 75.778, 75.829, 75.878, 75.934, 75.989, 76.044,
    76.098, 76.153, 76.303, 76.454, 76.604, 76.755, 76.906, 77.005, 77.104, 77.202, 77.3, 77.398,
    77.537, 77.677, 77.816, 77.956, 78.095, 78.286, 78.476, 78.665, 78.854, 79.043, 79.417, 79.798,
    80.185, 80.576, 80.972, 81.427, 81.879, 82.325, 82.762, 83.186, 83.602, 83.995, 84.363, 84.702,
    85.02, 85.37, 85.676, 85.933, 86.138, 86.305, 86.467, 86.562, 86.598, 86.568, 86.494, 86.4,
    86.275, 86.126, 85.958, 85.778
  ], [
    -111.831, -111.835, -111.843, -111.842, -111.829, -111.808, -111.78, -111.748, -111.71, -111.666, -111.618, -111.564,
    -111.508, -111.448, -111.386, -111.323, -111.258, -111.194, -111.13, -111.068, -111.009, -110.955, -110.904, -110.86,
    -110.821, -110.789, -110.762, -110.742, -110.727, -110.717, -110.711, -110.707, -110.705, -110.703, -110.701, -110.698,
    -110.694, -110.689, -110.683, -110.675, -110.665, -110.653, -110.64, -110.624, -110.608, -110.591, -110.572, -110.553,
    -110.534, -110.515, -110.497, -110.479, -110.464, -110.45, -110.439, -110.431, -110.427, -110.426, -110.428, -110.435,
    -110.445, -110.459, -110.476, -110.496, -110.519, -110.544, -110.572, -110.602, -110.634, -110.668, -110.703, -110.739,
    -110.777, -110.814, -110.852, -110.89, -110.928, -110.966, -111.004, -111.043, -111.081, -111.118, -111.155, -111.192,
    -111.228, -111.264, -111.3, -111.337, -111.376, -111.417, -111.461, -111.51, -111.564, -111.624, -111.689, -111.759,
    -111.834, -111.914, -111.998, -112.087, -112.181, -112.279, -112.382, -112.49, -112.602, -112.717, -112.837, -112.961,
    -113.087, -113.218, -113.35, -113.484, -113.619, -113.752, -113.881, -114.005, -114.121, -114.228, -114.324, -114.409,
    -114.481, -114.541, -114.587, -114.62, -114.641, -114.652, -114.652, -114.645, -114.631, -114.611, -114.589, -114.566,
    -114.545, -114.526, -114.513, -114.506, -114.507, -114.514, -114.527, -114.543, -114.56, -114.578, -114.595, -114.609,
    -114.622, -114.631, -114.639, -114.644, -114.646, -114.643, -114.635, -114.621, -114.601, -114.573, -114.539, -114.499,
    -114.453, -114.401, -114.343, -114.277, -114.204, -114.121, -114.026, -113.92, -113.796, -113.652, -113.486, -113.296,
    -113.082, -112.846, -112.59, -112.318, -112.031, -111.732, -111.421, -111.1, -110.766, -110.421, -110.067, -109.706,
    -109.344, -108.985, -108.634, -108.293, -107.965, -107.653, -107.355, -107.072, -106.8, -106.537, -106.28, -106.027,
    -105.775, -105.521, -105.265, -105.006, -104.745, -104.485, -104.231, -103.984, -103.749, -103.527, -103.317, -103.118,
    -102.927, -102.74, -102.555, -102.371, -102.187, -102.005, -101.821, -101.635, -101.449, -101.261, -101.075, -100.891,
    -100.71, -100.532, -100.358, -100.189, -100.024, -99.863, -99.708, -99.559, -99.417, -99.281, -99.153, -99.034,
    -98.923, -98.821, -98.725, -98.633, -98.544, -98.454, -98.368, -98.295, -98.245, -98.211, -98.187, -98.164,
    -98.128, -98.069, -97.989, -97.892, -97.779, -97.65, -97.504, -97.343, -97.171, -97.002, -96.86, -96.765,
    -96.711, -96.689, -96.688, -96.699, -96.713, -96.73, -96.749, -96.769, -96.785, -96.794, -96.797, -96.796,
    -96.792, -96.786, -96.779, -96.771, -96.762, -96.757, -96.763, -96.789, -96.826, -96.865, -96.899, -96.924,
    -96.934, -96.937, -96.938, -96.944, -96.956, -96.975, -96.996, -97.014, -97.032, -97.058, -97.1, -97.153,
    -97.211, -97.267, -97.314, -97.348, -97.372, -97.389, -97.402, -97.409, -97.411, -97.41, -97.41, -97.415,
    -97.426, -97.394, -97.282, -97.106, -96.89, -96.662, -96.453, -96.288, -96.187, -96.155, -96.186, -96.244,
    -96.303, -96.362, -96.421, -96.48, -96.528, -96.576, -96.624, -96.672, -96.72, -96.782, -96.844, -96.906,
    -96.969, -97.032, -97.102, -97.173, -97.244, -97.314, -97.385, -97.506, -97.626, -97.748, -97.87, -97.993,
    -98.128, -98.265, -98.403, -98.543, -98.683, -98.809, -98.936, -99.066, -99.198, -99.333, -99.436, -99.542,
    -99.649, -99.759, -99.871, -99.938, -100.008, -100.082, -100.158, -100.238, -100.357, -100.479, -100.603, -100.73,
    -100.859, -100.961, -101.068, -101.179, -101.296, -101.418, -101.342, -101.266, -101.188, -101.111, -101.033, -101.092,
    -101.152, -101.213, -101.275, -101.337, -101.265, -101.193, -101.12, -101.047, -100.974, -100.908, -100.842, -100.775,
    -100.707, -100.638, -100.842, -101.048, -101.255, -101.465, -101.677, -101.86, -102.044, -102.231, -102.419, -102.609,
    -102.816, -103.027, -103.243, -103.463, -103.689, -103.99, -104.301, -104.62, -104.95, -105.29, -106.005, -106.789,
    -107.65, -108.597, -109.64, -111.008, -112.532, -114.231, -116.119, -118.218, -120.592, -123.216, -126.1, -129.249,
    -132.834, -137.404, -142.479, -148.018, -153.941, -160.341, -167.794, -175.478, 176.901, 169.615, 162.867, 156.786,
    151.272, 146.334, 141.945, 138.057
  ]);

  return { NORTH };
});

/* ---- js/data/poles/south.js ---- */
/** South magnetic pole, one sample per year. */
JB.module('pg.earthAxis.parts.PolesSouth', (JB) => {
  const { series } = JB.require('pg.earthAxis.parts.PolesKit');

  const SOUTH = series('South magnetic (dip) pole', [
    -77.964, -77.971, -77.974, -77.98, -77.985, -77.989, -77.994, -77.999, -78.003, -78.007, -78.012, -78.016,
    -78.019, -78.023, -78.028, -78.031, -78.035, -78.039, -78.044, -78.048, -78.054, -78.06, -78.067, -78.075,
    -78.084, -78.094, -78.103, -78.115, -78.126, -78.139, -78.152, -78.164, -78.176, -78.189, -78.2, -78.211,
    -78.22, -78.229, -78.238, -78.245, -78.251, -78.257, -78.261, -78.264, -78.266, -78.266, -78.265, -78.263,
    -78.26, -78.256, -78.251, -78.246, -78.239, -78.234, -78.228, -78.222, -78.216, -78.209, -78.204, -78.198,
    -78.194, -78.188, -78.183, -78.178, -78.173, -78.169, -78.164, -78.16, -78.155, -78.149, -78.143, -78.138,
    -78.132, -78.126, -78.119, -78.112, -78.103, -78.094, -78.086, -78.076, -78.066, -78.055, -78.044, -78.031,
    -78.017, -78.003, -77.988, -77.973, -77.957, -77.941, -77.926, -77.91, -77.896, -77.882, -77.869, -77.859,
    -77.849, -77.84, -77.833, -77.828, -77.824, -77.822, -77.822, -77.823, -77.824, -77.827, -77.832, -77.836,
    -77.841, -77.847, -77.853, -77.86, -77.867, -77.873, -77.878, -77.883, -77.886, -77.887, -77.887, -77.885,
    -77.88, -77.873, -77.863, -77.853, -77.84, -77.826, -77.811, -77.797, -77.783, -77.771, -77.76, -77.752,
    -77.745, -77.742, -77.744, -77.75, -77.76, -77.774, -77.791, -77.81, -77.83, -77.851, -77.872, -77.891,
    -77.91, -77.927, -77.942, -77.957, -77.971, -77.982, -77.993, -78.004, -78.013, -78.02, -78.027, -78.034,
    -78.039, -78.042, -78.045, -78.046, -78.045, -78.043, -78.037, -78.028, -78.017, -78.001, -77.98, -77.952,
    -77.921, -77.886, -77.847, -77.804, -77.761, -77.716, -77.669, -77.62, -77.568, -77.51, -77.449, -77.383,
    -77.317, -77.248, -77.181, -77.116, -77.053, -76.991, -76.933, -76.875, -76.817, -76.76, -76.7, -76.639,
    -76.575, -76.509, -76.44, -76.368, -76.293, -76.216, -76.141, -76.067, -75.998, -75.932, -75.873, -75.819,
    -75.769, -75.722, -75.677, -75.634, -75.591, -75.549, -75.509, -75.467, -75.424, -75.381, -75.339, -75.296,
    -75.251, -75.208, -75.165, -75.122, -75.08, -75.038, -74.997, -74.956, -74.917, -74.879, -74.842, -74.807,
    -74.774, -74.742, -74.71, -74.678, -74.644, -74.608, -74.571, -74.532, -74.495, -74.46, -74.428, -74.398,
    -74.369, -74.337, -74.305, -74.271, -74.237, -74.203, -74.167, -74.13, -74.089, -74.045, -74.003, -73.968,
    -73.936, -73.906, -73.874, -73.836, -73.791, -73.739, -73.682, -73.62, -73.555, -73.485, -73.415, -73.346,
    -73.281, -73.218, -73.157, -73.1, -73.046, -72.996, -72.951, -72.913, -72.88, -72.848, -72.818, -72.787,
    -72.755, -72.722, -72.692, -72.662, -72.635, -72.607, -72.578, -72.548, -72.518, -72.487, -72.455, -72.422,
    -72.391, -72.359, -72.327, -72.292, -72.257, -72.221, -72.183, -72.144, -72.105, -72.066, -72.028, -71.989,
    -71.952, -71.923, -71.905, -71.895, -71.888, -71.879, -71.866, -71.843, -71.812, -71.77, -71.721, -71.668,
    -71.616, -71.563, -71.51, -71.458, -71.397, -71.336, -71.274, -71.213, -71.151, -71.082, -71.012, -70.942,
    -70.871, -70.801, -70.724, -70.646, -70.568, -70.491, -70.413, -70.328, -70.242, -70.157, -70.071, -69.987,
    -69.892, -69.797, -69.704, -69.61, -69.516, -69.424, -69.331, -69.239, -69.146, -69.054, -68.957, -68.859,
    -68.761, -68.663, -68.566, -68.48, -68.396, -68.314, -68.232, -68.15, -68.098, -68.045, -67.993, -67.941,
    -67.888, -67.752, -67.613, -67.475, -67.335, -67.194, -67.099, -67.001, -66.902, -66.802, -66.7, -66.626,
    -66.551, -66.478, -66.404, -66.331, -66.27, -66.208, -66.146, -66.085, -66.023, -65.967, -65.91, -65.853,
    -65.795, -65.738, -65.676, -65.613, -65.549, -65.486, -65.423, -65.363, -65.304, -65.244, -65.184, -65.125,
    -65.081, -65.038, -64.995, -64.952, -64.91, -64.885, -64.86, -64.836, -64.812, -64.788, -64.762, -64.737,
    -64.711, -64.687, -64.661, -64.638, -64.615, -64.591, -64.568, -64.545, -64.523, -64.5, -64.477, -64.454,
    -64.432, -64.401, -64.37, -64.34, -64.309, -64.279, -64.239, -64.199, -64.16, -64.12, -64.081, -64.035,
    -63.988, -63.942, -63.897, -63.851
  ], [
    -152.875, -153.251, -153.623, -154.003, -154.393, -154.792, -155.193, -155.596, -156.003, -156.409, -156.82, -157.233,
    -157.642, -158.052, -158.46, -158.866, -159.27, -159.669, -160.06, -160.448, -160.832, -161.206, -161.572, -161.927,
    -162.275, -162.616, -162.953, -163.281, -163.609, -163.931, -164.251, -164.567, -164.883, -165.192, -165.499, -165.807,
    -166.112, -166.417, -166.718, -167.021, -167.323, -167.624, -167.924, -168.225, -168.525, -168.825, -169.124, -169.425,
    -169.723, -170.023, -170.322, -170.622, -170.922, -171.22, -171.518, -171.816, -172.11, -172.402, -172.69, -172.973,
    -173.248, -173.519, -173.782, -174.035, -174.281, -174.519, -174.743, -174.96, -175.167, -175.367, -175.56, -175.752,
    -175.946, -176.141, -176.343, -176.553, -176.772, -176.997, -177.228, -177.465, -177.71, -177.961, -178.218, -178.477,
    -178.739, -178.996, -179.254, -179.505, -179.748, -179.986, 179.786, 179.564, 179.351, 179.143, 178.939, 178.741,
    178.543, 178.348, 178.151, 177.957, 177.763, 177.569, 177.375, 177.182, 176.988, 176.791, 176.596, 176.398,
    176.196, 175.995, 175.787, 175.577, 175.357, 175.134, 174.9, 174.658, 174.403, 174.131, 173.845, 173.537,
    173.211, 172.87, 172.513, 172.142, 171.762, 171.373, 170.98, 170.581, 170.186, 169.793, 169.412, 169.044,
    168.694, 168.366, 168.065, 167.791, 167.544, 167.327, 167.13, 166.953, 166.791, 166.636, 166.488, 166.344,
    166.201, 166.062, 165.92, 165.778, 165.632, 165.48, 165.324, 165.164, 164.997, 164.828, 164.655, 164.483,
    164.313, 164.143, 163.983, 163.825, 163.679, 163.543, 163.415, 163.297, 163.186, 163.078, 162.968, 162.855,
    162.735, 162.615, 162.49, 162.364, 162.24, 162.118, 161.995, 161.872, 161.739, 161.6, 161.46, 161.314,
    161.178, 161.051, 160.936, 160.832, 160.731, 160.634, 160.538, 160.434, 160.313, 160.172, 160.007, 159.818,
    159.605, 159.37, 159.109, 158.823, 158.513, 158.189, 157.862, 157.536, 157.225, 156.931, 156.656, 156.4,
    156.16, 155.934, 155.722, 155.523, 155.34, 155.173, 155.02, 154.878, 154.743, 154.615, 154.494, 154.374,
    154.257, 154.145, 154.037, 153.935, 153.839, 153.75, 153.668, 153.596, 153.536, 153.485, 153.446, 153.418,
    153.401, 153.394, 153.389, 153.384, 153.371, 153.345, 153.305, 153.246, 153.168, 153.074, 152.966, 152.847,
    152.718, 152.581, 152.441, 152.305, 152.181, 152.079, 152.002, 151.943, 151.886, 151.826, 151.768, 151.716,
    151.662, 151.598, 151.516, 151.404, 151.255, 151.078, 150.885, 150.685, 150.486, 150.293, 150.109, 149.933,
    149.767, 149.609, 149.453, 149.305, 149.166, 149.038, 148.922, 148.819, 148.727, 148.644, 148.569, 148.498,
    148.428, 148.365, 148.315, 148.277, 148.243, 148.207, 148.177, 148.154, 148.143, 148.14, 148.144, 148.156,
    148.177, 148.209, 148.254, 148.313, 148.383, 148.461, 148.548, 148.642, 148.745, 148.848, 148.946, 149.031,
    149.11, 149.153, 149.124, 149.03, 148.888, 148.726, 148.569, 148.44, 148.349, 148.309, 148.324, 148.369,
    148.412, 148.455, 148.499, 148.542, 148.562, 148.582, 148.602, 148.622, 148.641, 148.62, 148.599, 148.578,
    148.558, 148.537, 148.469, 148.401, 148.334, 148.268, 148.202, 148.084, 147.967, 147.852, 147.737, 147.624,
    147.453, 147.284, 147.117, 146.951, 146.788, 146.579, 146.371, 146.166, 145.963, 145.762, 145.523, 145.287,
    145.053, 144.82, 144.59, 144.556, 144.524, 144.495, 144.467, 144.44, 144.264, 144.087, 143.908, 143.728,
    143.546, 143.135, 142.724, 142.316, 141.909, 141.504, 141.256, 141.004, 140.749, 140.49, 140.228, 140.087,
    139.946, 139.807, 139.668, 139.53, 139.504, 139.478, 139.451, 139.426, 139.4, 139.425, 139.45, 139.474,
    139.498, 139.522, 139.488, 139.453, 139.418, 139.384, 139.349, 139.314, 139.28, 139.246, 139.212, 139.178,
    139.122, 139.067, 139.011, 138.956, 138.902, 138.867, 138.832, 138.798, 138.764, 138.73, 138.644, 138.558,
    138.473, 138.388, 138.303, 138.211, 138.12, 138.029, 137.938, 137.848, 137.742, 137.637, 137.532, 137.428,
    137.325, 137.176, 137.028, 136.881, 136.734, 136.597, 136.449, 136.303, 136.156, 136.011, 135.866, 135.703,
    135.542, 135.381, 135.221, 135.061
  ]);

  return { SOUTH };
});

/* ---- js/data/poles.js ---- */
/**
 * Earth Axis Explorer: modelled positions of the magnetic (dip) poles, one sample per year.
 *
 * Source: NOAA National Centers for Environmental Information (NCEI),
 *   "Wandering of the Geomagnetic Poles", IGRF pole locations 1590-2025
 *   https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles
 *   (raw files: https://www.ngdc.noaa.gov/geomag/data/poles/NP.xy and SP.xy)
 * 1590-1899 come from the historical gufm1 field model, 1900-2025 from the
 * International Geomagnetic Reference Field (IGRF). Dip poles are where the field
 * is vertical; they are not antipodal. Longitudes are converted from 0..360 E to
 * -180..180 (east positive); values are rounded to 0.001 degrees.
 *
 * Also from NCEI (WMM2025, epoch 2025.0): the centred-dipole "geomagnetic" poles sit
 * at 80.85 N 72.76 W and 80.85 S 107.24 E, and the dipole axis is inclined 9.21 degrees
 * to Earth's rotation axis. The NCEI-reported 2025 North dip pole is 85.762 N 139.298 E.
 */
JB.module('pg.earthAxis.poles', (JB) => {
  const { FROM, TO } = JB.require('pg.earthAxis.parts.PolesKit');
  const { NORTH } = JB.require('pg.earthAxis.parts.PolesNorth');
  const { SOUTH } = JB.require('pg.earthAxis.parts.PolesSouth');

  return Object.freeze({
    FROM, TO,
    /** Timeline spans offered in the UI (inclusive years). */
    SPANS: Object.freeze({
      modern: Object.freeze({ id: 'modern', label: '1900 to 2025', from: 1900, to: TO, model: 'IGRF' }),
      historic: Object.freeze({ id: 'historic', label: '1590 to 2025', from: FROM, to: TO, model: 'gufm1 + IGRF' }),
    }),
    /** Centred-dipole (geomagnetic) poles and dipole tilt, WMM2025 epoch 2025.0. */
    DIPOLE_2025: Object.freeze({ north: Object.freeze({ lat: 80.85, lng: -72.76 }), south: Object.freeze({ lat: -80.85, lng: 107.24 }), tiltDeg: 9.21 }),
    north: NORTH,
    south: SOUTH,
  });
});

/* ---- js/data/places.js ---- */
/**
 * Earth Axis Explorer: the points of interest shown on the globe and in the
 * "Poles & places" list. Geographic poles are fixed; the magnetic entries are
 * `dynamic`: their marker follows the year on the timeline (see data/poles.js),
 * while `survey2005` keeps the 2005 reference position quoted in the copy.
 *
 * `tone` names a design token (read from CSS at runtime), never a raw colour.
 */
JB.module('pg.earthAxis.places', () => {
  const list = [
    {
      id: 'geo-n', key: '1', short: 'Geo N', name: 'Geographic North Pole', type: 'geo', tone: '--jb-blue', icon: 'fa-location-crosshairs',
      lat: 90, lng: 0,
      desc: 'The northernmost point on Earth, where the imaginary spin axis passes through the surface. It is a fixed point in the middle of the Arctic Ocean.',
    },
    {
      id: 'geo-s', key: '2', short: 'Geo S', name: 'Geographic South Pole', type: 'geo', tone: '--jb-blue', icon: 'fa-location-crosshairs',
      lat: -90, lng: 0, elevationM: 2835,
      desc: 'The southernmost point on Earth, where the spin axis intersects the surface on the continent of Antarctica. It is located at an altitude of 2,835 meters.',
    },
    {
      id: 'mag-n', key: '3', short: 'Mag N', name: 'North Magnetic Pole (NMP)', type: 'mag', tone: '--jb-pink', icon: 'fa-magnet', dynamic: 'north',
      survey2005: { lat: 82.7, lng: -114.4, kmFromGeo: 810, milesFromGeo: 503 },
      desc: 'The point where magnetic field lines are vertical. In 2005, it was ~810km (503 miles) from the geographic pole.',
    },
    {
      id: 'mag-s', key: '4', short: 'Mag S', name: 'South Magnetic Pole (SMP)', type: 'mag', tone: '--jb-pink', icon: 'fa-magnet', dynamic: 'south',
      survey2005: { lat: -64.4, lng: 137.3, kmFromGeo: 2826, milesFromGeo: 1756 },
      desc: 'Located off the coast of Antarctica. In 2005, it was ~2,826km (1,756 miles) from the geographic pole.',
    },
    {
      id: 'focus', key: '5', short: 'Tamil Nadu', name: 'Tamil Nadu, India', type: 'focus', tone: '--jb-success', icon: 'fa-location-dot',
      lat: 11.1271, lng: 78.6569,
      desc: 'Primary observation zone for this laboratory simulation. Baseline coordinates for local planetary diagnostics.',
    },
  ];

  /** Where the camera starts (and where "reset view" returns): the observation zone. */
  const HOME_VIEW = Object.freeze({ lat: 11.12, lng: 78.65, altitude: 2 });
  /** Camera altitude used when flying to a selected place or country (globe radii). */
  const FOCUS_ALTITUDE = 1.5;

  list.forEach(Object.freeze);
  const byId = (id) => list.find((p) => p.id === id) || null;
  return Object.freeze({ list: Object.freeze(list), byId, HOME_VIEW, FOCUS_ALTITUDE });
});

/* ---- js/data/config.js ---- */
/**
 * Earth Axis Explorer: constants and third-party asset locations.
 *
 * Every remote URL is pinned to an exact version so the page renders the same
 * tomorrow as today. Each asset lists mirrors; the loader tries them in order.
 *   globe.gl 2.46.2   UMD bundle, includes three.js (no further script requests)
 *   three-globe 2.45.7 example textures (NASA Blue Marble / Black Marble, topology, night sky)
 *   Natural Earth 1:110m admin-0 countries (as shipped with globe.gl 2.46.2 examples)
 */
JB.module('pg.earthAxis.config', () => {
  const GLOBE_GL = '2.46.2';
  const THREE_GLOBE = '2.45.7';
  const tex = (file) => [
    'https://cdn.jsdelivr.net/npm/three-globe@' + THREE_GLOBE + '/example/img/' + file,
    'https://unpkg.com/three-globe@' + THREE_GLOBE + '/example/img/' + file,
  ];

  return Object.freeze({
    versions: Object.freeze({ globeGl: GLOBE_GL, threeGlobe: THREE_GLOBE }),
    libs: Object.freeze({
      globe: Object.freeze([
        'https://cdn.jsdelivr.net/npm/globe.gl@' + GLOBE_GL + '/dist/globe.gl.min.js',
        'https://unpkg.com/globe.gl@' + GLOBE_GL + '/dist/globe.gl.min.js',
      ]),
    }),
    textures: Object.freeze({
      day: Object.freeze(tex('earth-blue-marble.jpg')),
      night: Object.freeze(tex('earth-night.jpg')),
      bump: Object.freeze(tex('earth-topology.png')),
      sky: Object.freeze(tex('night-sky.png')),
    }),
    countries: Object.freeze([
      'https://cdn.jsdelivr.net/npm/globe.gl@' + GLOBE_GL + '/example/datasets/ne_110m_admin_0_countries.geojson',
      'https://unpkg.com/globe.gl@' + GLOBE_GL + '/example/datasets/ne_110m_admin_0_countries.geojson',
    ]),
    /** Give up on a CDN mirror after this long and try the next one. */
    loadTimeoutMs: 20000,

    /* Physical constants (kept from the original simulation). */
    EARTH_RADIUS_KM: 6371,
    /** Rotation speed of the surface at the equator, km/h (40,075 km / ~23.93 h). */
    EQUATORIAL_SPEED_KMH: 1670,

    /* Interaction tuning */
    autoRotateSpeed: 0.5,
    flyMs: 1000,
    searchFlyMs: 1500,
    introFlyMs: 2000,
    /** Timeline playback speeds in years per second. */
    speeds: Object.freeze([
      Object.freeze({ id: '1x', label: '1×', yps: 6 }),
      Object.freeze({ id: '2x', label: '2×', yps: 15 }),
      Object.freeze({ id: '5x', label: '5×', yps: 40 }),
    ]),
  });
});

/* ---- js/data/copy.js ---- */
/**
 * Earth Axis Explorer: all educational copy and labels, in one place.
 * Numbers that depend on the year are filled in at runtime from data/poles.js.
 * Sources: NOAA NCEI "Wandering of the Geomagnetic Poles" (dip/dipole poles, auroral oval),
 * IAU 2006 precession model (obliquity), standard solar-geometry formulas (seasons).
 */
JB.module('pg.earthAxis.copy', () => {
  return Object.freeze({
    pitch: 'Geographic vs magnetic poles on a live Earth: scrub 435 years of magnetic drift and tilt the seasons.',
    selectPrompt: 'Select a feature or pole on the globe to analyze its physical properties.',

    cards: Object.freeze({
      drift: Object.freeze({
        title: 'Magnetic Drift Update',
        // {speed} {year} {early} are filled from the pole series (NOAA/IGRF).
        template: 'Modelled drift speed in {year}: {speed} km/year towards Siberia. Historically, this was only {early} km/year before 1970.',
      }),
      geodynamo: Object.freeze({
        title: 'The Geodynamo Effect',
        text: 'The field is generated by swirling molten iron in the outer core, not a solid magnet.',
      }),
      dipole: Object.freeze({
        title: 'Dip pole vs dipole pole',
        text: 'The dip poles shown here are where field lines are vertical. The best-fit dipole axis (WMM2025) is tilted 9.21° from the spin axis and meets the surface at 80.85°N 72.76°W. Auroral ovals centre on that dipole pole, about 15° to 25° away from it.',
      }),
      tilt: Object.freeze({
        title: 'Why tilt makes seasons',
        text: 'The spin axis leans about 23.4° from the perpendicular to Earth’s orbit and keeps pointing the same way in space. As Earth orbits, each hemisphere takes turns leaning toward the Sun: longer days and a higher Sun mean summer. Distance from the Sun plays almost no part.',
      }),
      obliquity: Object.freeze({
        title: 'The tilt itself drifts',
        text: 'Obliquity swings between about 22.1° and 24.5° over a 41,000-year cycle. It is currently shrinking by roughly 0.47 arc-seconds a year, which nudges the tropics toward the equator by about 15 m a year.',
      }),
    }),

    phenomena: Object.freeze({
      'polar-day': Object.freeze({ label: 'Midnight sun', icon: 'fa-sun', text: 'The Sun never sets: this latitude lies inside the polar circle on the sunlit side of the tilt.' }),
      'polar-night': Object.freeze({ label: 'Polar night', icon: 'fa-moon', text: 'The Sun never rises: the tilt turns this latitude away from the Sun for the whole rotation.' }),
      day: Object.freeze({ label: 'Day and night', icon: 'fa-circle-half-stroke', text: 'The Sun rises and sets. Day length depends on latitude and on how far the tilt leans this hemisphere toward the Sun.' }),
    }),

    /** Season presets, day-of-year in a common (non-leap) year. */
    seasons: Object.freeze([
      Object.freeze({ id: 'mar', label: 'Mar equinox', short: 'Mar', day: 79 }),
      Object.freeze({ id: 'jun', label: 'Jun solstice', short: 'Jun', day: 172 }),
      Object.freeze({ id: 'sep', label: 'Sep equinox', short: 'Sep', day: 265 }),
      Object.freeze({ id: 'dec', label: 'Dec solstice', short: 'Dec', day: 355 }),
    ]),

    tips: Object.freeze({
      distN: 'Great-circle distance from the view centre to the geographic North Pole',
      speed: 'How fast Earth’s rotation carries the surface here (1,670 km/h × cos latitude)',
      distMag: 'Distance from the view centre to the North magnetic pole in the selected year',
      decl: 'Bearing to the magnetic dip pole minus true north. A teaching approximation: real declination also depends on local field anomalies',
      daylight: 'Hours of sunlight on the selected date at this latitude (geometric Sun centre)',
      noon: 'Height of the Sun above the horizon at local noon on the selected date',
      offset: 'Great-circle distance between the magnetic and the geographic pole',
      driftSpeed: 'How far the pole moved in one year around the selected date',
      obliquity: 'Axial tilt for the selected year (IAU 2006 formula)',
      subsolar: 'Latitude where the Sun is straight overhead at noon on the selected date',
      polarCircle: 'Latitude beyond which the Sun can stay up (or down) for 24 hours: 90° minus the tilt',
    }),

    /** Timeline milestones (NOAA NCEI "Wandering of the Geomagnetic Poles"). */
    milestones: Object.freeze([
      Object.freeze({ year: 1831, label: '1831: James Clark Ross locates the north dip pole in northern Canada' }),
      Object.freeze({ year: 1948, label: '1948: Canada begins regular magnetic surveys of the pole' }),
      Object.freeze({ year: 2007, label: '2007: last field survey measures ~55 km per year' }),
    ]),

    fallback: Object.freeze({
      title: '3D globe unavailable',
      text: 'WebGL or the globe library could not load here, so you are seeing the 2D polar map. Every readout, the timeline and the season controls still work.',
    }),
  });
});

/* ---- js/core/geo/kit.js ---- */
/** Shared by the parts of geo.js. */
JB.module('pg.earthAxis.parts.GeoKit', () => {
  const R_KM = 6371;
  const RAD = Math.PI / 180;
  const toRad = (d) => d * RAD;
  const toDeg = (r) => r / RAD;

  return { R_KM, toRad, toDeg };
});

/* ---- js/core/geo/sphere.js ---- */
/** Angles, vectors and great circles. */
JB.module('pg.earthAxis.parts.GeoSphere', (JB) => {
  const { toRad, toDeg, R_KM } = JB.require('pg.earthAxis.parts.GeoKit');

  const clamp1 = (v) => Math.max(-1, Math.min(1, v));

  /** Wrap a longitude into (-180, 180]. */
  function normLng(lng) {
    let l = ((lng + 180) % 360 + 360) % 360 - 180;
    if (l === -180) l = 180;
    return l;
  }

  /** Unit vector (x toward 0°E on the equator, z toward the North Pole). */
  function toVec(p) {
    const φ = toRad(p.lat), λ = toRad(p.lng);
    return [Math.cos(φ) * Math.cos(λ), Math.cos(φ) * Math.sin(λ), Math.sin(φ)];
  }

  function fromVec(v) {
    const n = Math.hypot(v[0], v[1], v[2]) || 1;
    const x = v[0] / n, y = v[1] / n, z = v[2] / n;
    const lat = toDeg(Math.asin(clamp1(z)));
    const lng = Math.abs(lat) > 89.999999 ? 0 : normLng(toDeg(Math.atan2(y, x)));
    return { lat, lng };
  }

  /** Central angle between two points, radians (haversine: stable for small distances). */
  function centralAngle(a, b) {
    const φ1 = toRad(a.lat), φ2 = toRad(b.lat);
    const dφ = φ2 - φ1, dλ = toRad(b.lng - a.lng);
    const h = Math.sin(dφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
    return 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  const greatCircleKm = (a, b, radiusKm) => centralAngle(a, b) * (radiusKm || R_KM);

  /** Initial great-circle bearing from a to b, degrees clockwise from true north in [0, 360). */
  function initialBearing(a, b) {
    const φ1 = toRad(a.lat), φ2 = toRad(b.lat), dλ = toRad(b.lng - a.lng);
    const y = Math.sin(dλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }

  /** Spherical linear interpolation along the shorter great circle (handles the antimeridian). */
  function slerp(a, b, t) {
    if (t <= 0) return { lat: a.lat, lng: a.lng };
    if (t >= 1) return { lat: b.lat, lng: b.lng };
    const va = toVec(a), vb = toVec(b);
    const ω = centralAngle(a, b);
    if (ω < 1e-12) return { lat: a.lat, lng: a.lng };
    const s = Math.sin(ω);
    const ka = Math.sin((1 - t) * ω) / s, kb = Math.sin(t * ω) / s;
    return fromVec([ka * va[0] + kb * vb[0], ka * va[1] + kb * vb[1], ka * va[2] + kb * vb[2]]);
  }

  /** n+1 points along the great circle from a to b, as [lat, lng] pairs (globe.gl path format). */
  function greatCirclePath(a, b, n) {
    const steps = Math.max(1, n || 32), out = [];
    for (let i = 0; i <= steps; i++) { const p = slerp(a, b, i / steps); out.push([p.lat, p.lng]); }
    return out;
  }

  /** A parallel (circle of constant latitude) as [lat, lng] pairs, closed. */
  function latitudeCircle(lat, stepDeg) {
    const step = stepDeg || 4, out = [];
    for (let l = -180; l <= 180 + 1e-9; l += step) out.push([lat, l]);
    return out;
  }

  /** Speed of the surface due to Earth's rotation at a latitude (km/h). */
  const surfaceSpeedKmh = (lat, equatorialKmh) => (equatorialKmh || 1670) * Math.cos(toRad(lat));

  /**
   * Teaching approximation of magnetic declination: the angle between true north and the
   * great-circle direction to the magnetic dip pole, in (-180, 180], east positive.
   * Returns null at the geographic poles (true north is undefined) or at the dip pole itself.
   */
  function declinationApprox(observer, magPole) {
    if (Math.abs(observer.lat) > 89.9999 || centralAngle(observer, magPole) < 1e-9) return null;
    const b = initialBearing(observer, magPole);
    return b > 180 ? b - 360 : b;
  }

  return { normLng, toVec, fromVec, centralAngle, greatCircleKm, initialBearing, slerp, greatCirclePath, latitudeCircle, surfaceSpeedKmh, declinationApprox };
});

/* ---- js/core/geo/shapes.js ---- */
/** Polar projection and centres of shapes. */
JB.module('pg.earthAxis.parts.GeoShapes', (JB) => {
  const { toRad, toDeg } = JB.require('pg.earthAxis.parts.GeoKit');
  const { normLng } = JB.require('pg.earthAxis.parts.GeoSphere');

  /**
   * Azimuthal equidistant projection centred on a pole. Returns { x, y, r } where r = 1 at
   * `maxColat` degrees from the pole. SVG orientation (y grows downward):
   * north view has 0° longitude at the bottom, south view has it at the top, east increases
   * counter-clockwise (north) / clockwise (south), as seen from above each pole.
   */
  function polarProject(p, hemi, maxColat) {
    const colat = hemi === 'south' ? 90 + p.lat : 90 - p.lat;
    const r = colat / (maxColat || 40);
    const λ = toRad(p.lng);
    return hemi === 'south' ? { x: r * Math.sin(λ), y: -r * Math.cos(λ), r } : { x: r * Math.sin(λ), y: r * Math.cos(λ), r };
  }

  /** Inverse of polarProject. */
  function polarUnproject(x, y, hemi, maxColat) {
    const r = Math.hypot(x, y);
    const colat = r * (maxColat || 40);
    const lng = r < 1e-12 ? 0 : normLng(toDeg(hemi === 'south' ? Math.atan2(x, -y) : Math.atan2(x, y)));
    const lat = hemi === 'south' ? colat - 90 : 90 - colat;
    return { lat: Math.max(-90, Math.min(90, lat)), lng };
  }

  /** Signed area and centroid of a lng/lat ring (planar shoelace, fine for country-sized rings). */
  function ringCentroid(ring) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, n = ring.length, j = n - 1; i < n; j = i++) {
      const [x0, y0] = ring[j], [x1, y1] = ring[i];
      const f = x0 * y1 - x1 * y0;
      a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
    }
    if (Math.abs(a) < 1e-12) {
      const m = ring.reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]);
      return { area: 0, lng: m[0] / ring.length, lat: m[1] / ring.length };
    }
    return { area: Math.abs(a / 2), lng: cx / (3 * a), lat: cy / (3 * a) };
  }

  /** Label point of a GeoJSON Polygon / MultiPolygon: centroid of its largest outer ring. */
  function geometryCentroid(geometry) {
    if (!geometry || !geometry.coordinates) return null;
    const polys = geometry.type === 'MultiPolygon' ? geometry.coordinates : geometry.type === 'Polygon' ? [geometry.coordinates] : [];
    let best = null;
    polys.forEach((poly) => { const c = poly && poly[0] && poly[0].length ? ringCentroid(poly[0]) : null; if (c && (!best || c.area > best.area)) best = c; });
    return best ? { lat: best.lat, lng: normLng(best.lng) } : null;
  }

  return { polarProject, polarUnproject, ringCentroid, geometryCentroid };
});

/* ---- js/core/geo.js ---- */
/**
 * Earth Axis Explorer: spherical geometry. Pure, DOM-free, deterministic.
 * Points are { lat, lng } in degrees (east and north positive).
 */
JB.module('pg.earthAxis.geo', (JB) => {
  const { toRad, toDeg, R_KM } = JB.require('pg.earthAxis.parts.GeoKit');
  const { normLng, toVec, fromVec, centralAngle, greatCircleKm, initialBearing, slerp, greatCirclePath, latitudeCircle, surfaceSpeedKmh, declinationApprox } = JB.require('pg.earthAxis.parts.GeoSphere');
  const { polarProject, polarUnproject, ringCentroid, geometryCentroid } = JB.require('pg.earthAxis.parts.GeoShapes');

  return { R_KM, toRad, toDeg, normLng, toVec, fromVec, centralAngle, greatCircleKm, initialBearing, slerp, greatCirclePath, latitudeCircle, surfaceSpeedKmh, declinationApprox, polarProject, polarUnproject, ringCentroid, geometryCentroid };
});

/* ---- js/core/drift/path.js ---- */
/** Where a pole was, how far and how fast it moved. */
JB.module('pg.earthAxis.parts.DriftPath', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');

  const clampYear = (s, y) => Math.max(s.from, Math.min(s.to, y));
  const sample = (s, i) => ({ lat: s.lat[i], lng: s.lng[i] });

  /** Interpolated pole position for a (fractional) year, clamped to the series range. */
  function poleAt(series, year) {
    const y = clampYear(series, year);
    const f = (y - series.from) / series.step;
    const i = Math.min(Math.floor(f), series.lat.length - 1);
    const t = f - i;
    const p = i >= series.lat.length - 1 || t < 1e-9 ? sample(series, i) : geo.slerp(sample(series, i), sample(series, i + 1), t);
    return { lat: p.lat, lng: p.lng, year: y };
  }

  /** Positions from `from` to `to` inclusive at every sample year, plus exact fractional end points. */
  function trail(series, from, to, everyYears) {
    const a = clampYear(series, Math.min(from, to)), b = clampYear(series, Math.max(from, to));
    const every = Math.max(series.step, everyYears || series.step);
    const out = [poleAt(series, a)];
    for (let y = Math.ceil(a / every) * every; y < b; y += every) if (y > a) out.push(poleAt(series, y));
    if (b > a) out.push(poleAt(series, b));
    return out;
  }

  /** Length of the drift path between two years, km. */
  function pathLengthKm(series, from, to, radiusKm) {
    const pts = trail(series, from, to, series.step);
    let d = 0;
    for (let i = 1; i < pts.length; i++) d += geo.greatCircleKm(pts[i - 1], pts[i], radiusKm);
    return d;
  }

  /** Drift speed around a year (km/year): distance covered over the one-year window centred on it. */
  function speedKmPerYear(series, year, radiusKm) {
    let a = year - 0.5, b = year + 0.5;
    if (a < series.from) { a = series.from; b = a + 1; }
    if (b > series.to) { b = series.to; a = b - 1; }
    return pathLengthKm(series, a, b, radiusKm) / (b - a);
  }

  /** Average speed over a span, km/year. */
  const averageSpeedKmPerYear = (series, from, to, radiusKm) => (to === from ? 0 : pathLengthKm(series, from, to, radiusKm) / Math.abs(to - from));

  /** Distance from the pole of `series` (in `year`) to the geographic pole of the same hemisphere. */
  function offsetFromGeoKm(series, year, radiusKm) {
    const p = poleAt(series, year);
    return geo.greatCircleKm(p, { lat: p.lat >= 0 ? 90 : -90, lng: 0 }, radiusKm);
  }

  /** Year (within the series) at which a series came closest to its geographic pole. */
  function closestApproach(series, radiusKm) {
    let best = { year: series.from, km: Infinity };
    for (let y = series.from; y <= series.to; y += series.step) { const km = offsetFromGeoKm(series, y, radiusKm); if (km < best.km) best = { year: y, km }; }
    return best;
  }

  /** Speeds for every sample year (for sparklines). */
  const speedSeries = (series, from, to, radiusKm) => {
    const out = [];
    for (let y = Math.max(series.from, from); y <= Math.min(series.to, to); y += series.step) out.push({ year: y, v: speedKmPerYear(series, y, radiusKm) });
    return out;
  };

  return { poleAt, trail, pathLengthKm, speedKmPerYear, averageSpeedKmPerYear, offsetFromGeoKm, closestApproach, speedSeries };
});

/* ---- js/core/drift/timeline.js ---- */
/** A year that can be played. */
JB.module('pg.earthAxis.parts.DriftTimeline', (JB) => {
  const Emitter = JB.require('core.Emitter');

  /**
   * Timeline: year playback engine.
   *   const tl = new Timeline({ from: 1900, to: 2025, year: 2025, speed: 15 });
   *   tl.on('change', ({ year }) => ...); tl.play(); tl.tick(dt);
   * Events: change {year, playing}, play, pause, end, span {from, to}
   */
  class Timeline extends Emitter {
    constructor(opts) {
      super();
      const o = Object.assign({ from: 1900, to: 2025, speed: 10 }, opts);
      this.from = o.from; this.to = o.to; this.speed = o.speed;
      this.year = this._clamp(o.year == null ? o.to : o.year);
      this.playing = false;
    }
    _clamp(y) { return Math.max(this.from, Math.min(this.to, y)); }
    get progress() { return this.to === this.from ? 1 : (this.year - this.from) / (this.to - this.from); }
    get atEnd() { return this.year >= this.to - 1e-9; }

    setYear(y) {
      const v = this._clamp(Number(y));
      if (!Number.isFinite(v) || Math.abs(v - this.year) < 1e-9) return false;
      this.year = v;
      this.emit('change', { year: v, playing: this.playing });
      return true;
    }
    /** Move by whole years from the current (rounded) year. */
    step(delta) { return this.setYear(Math.round(this.year) + delta); }
    setSpeed(yps) { if (yps > 0) this.speed = yps; return this.speed; }

    setSpan(from, to) {
      if (!(to > from)) throw new RangeError('Timeline span must have to > from');
      this.from = from; this.to = to;
      this.emit('span', { from, to });
      const y = this._clamp(this.year);
      if (y !== this.year) { this.year = y; this.emit('change', { year: y, playing: this.playing }); }
    }

    play() {
      if (this.playing) return false;
      if (this.atEnd) this.setYear(this.from);
      this.playing = true;
      this.emit('play', { year: this.year });
      return true;
    }
    pause() {
      if (!this.playing) return false;
      this.playing = false;
      this.emit('pause', { year: this.year });
      return true;
    }
    toggle() { return this.playing ? (this.pause(), false) : (this.play(), true); }

    /** Advance playback by dt seconds. Stops (and emits 'end') at the last year. */
    tick(dt) {
      if (!this.playing || !(dt > 0)) return this.year;
      const next = Math.min(this.to, this.year + this.speed * dt);
      this.setYear(next);
      if (next >= this.to) { this.playing = false; this.emit('pause', { year: this.year }); this.emit('end', { year: this.year }); }
      return this.year;
    }
  }

  return { Timeline };
});

/* ---- js/core/drift.js ---- */
/**
 * Earth Axis Explorer: magnetic pole drift over time.
 *   - pure functions over a yearly pole series (data/poles.js): position at any (fractional)
 *     year, trail, drift speed, distance to the geographic pole
 *   - Timeline: a DOM-free playback engine (Emitter) the UI drives with a frame clock
 */
JB.module('pg.earthAxis.drift', (JB) => {
  const { poleAt, trail, pathLengthKm, speedKmPerYear, averageSpeedKmPerYear, offsetFromGeoKm, closestApproach, speedSeries } = JB.require('pg.earthAxis.parts.DriftPath');
  const { Timeline } = JB.require('pg.earthAxis.parts.DriftTimeline');

  return { poleAt, trail, pathLengthKm, speedKmPerYear, averageSpeedKmPerYear, offsetFromGeoKm, closestApproach, speedSeries, Timeline };
});

/* ---- js/core/sun.js ---- */
/**
 * Earth Axis Explorer: axial tilt and seasons. Pure, DOM-free.
 *   obliquity    IAU 2006 (Capitaine et al. 2003) mean obliquity of the ecliptic
 *   declination  Astronomical Almanac low-precision Sun position (about 0.01° accuracy)
 *   day length   sunrise hour angle for the geometric centre of the Sun (no refraction)
 */
JB.module('pg.earthAxis.sun', () => {
  const RAD = Math.PI / 180;
  const DAY_MS = 86400000;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /** Mean obliquity (axial tilt) in degrees for a (fractional) calendar year. */
  function obliquityDeg(year) {
    const T = (year - 2000) / 100;
    const arcsec = 84381.406 - 46.836769 * T - 0.0001831 * T * T + 0.0020034 * T ** 3 - 0.000000576 * T ** 4 - 0.0000000434 * T ** 5;
    return arcsec / 3600;
  }

  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const daysInYear = (y) => (isLeap(y) ? 366 : 365);

  /** Days from J2000.0 (2000-01-01 12:00) to local noon of day-of-year `doy` (1-based) in `year`. */
  function daysSinceJ2000(year, doy) {
    const jan1 = new Date(0); jan1.setUTCFullYear(Math.floor(year), 0, 1); jan1.setUTCHours(12, 0, 0, 0);
    return (jan1.getTime() - Date.UTC(2000, 0, 1, 12)) / DAY_MS + (doy - 1);
  }

  /** Sun's ecliptic longitude, degrees [0, 360). */
  function eclipticLongitude(n) {
    const L = 280.46 + 0.9856474 * n;
    const g = (357.528 + 0.9856003 * n) * RAD;
    return (((L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) + 360) % 360;
  }

  /** Solar declination (subsolar latitude), degrees, for day-of-year `doy` of `year`. */
  function solarDeclinationDeg(doy, year) {
    const y = year == null ? 2025 : year;
    const n = daysSinceJ2000(y, doy);
    const ε = obliquityDeg(y + (doy - 1) / daysInYear(Math.floor(y))) * RAD;
    return Math.asin(Math.sin(ε) * Math.sin(eclipticLongitude(n) * RAD)) / RAD;
  }

  /**
   * Daylight at a latitude for a given solar declination.
   * kind: 'day' (normal), 'polar-day' (midnight sun) or 'polar-night'.
   */
  function daylight(latDeg, declDeg) {
    const cosH = -Math.tan(latDeg * RAD) * Math.tan(declDeg * RAD);
    if (!Number.isFinite(cosH) || Math.abs(latDeg) >= 90) {
      // exactly at a pole: day if the Sun is on that side of the equator
      const sunUp = Math.sign(latDeg) === Math.sign(declDeg) && declDeg !== 0;
      return { hours: sunUp ? 24 : declDeg === 0 ? 12 : 0, kind: sunUp ? 'polar-day' : declDeg === 0 ? 'day' : 'polar-night' };
    }
    if (cosH <= -1) return { hours: 24, kind: 'polar-day' };
    if (cosH >= 1) return { hours: 0, kind: 'polar-night' };
    return { hours: (2 * Math.acos(cosH)) / RAD / 15, kind: 'day' };
  }

  /** Height of the Sun above the horizon at local solar noon, degrees (negative = below). */
  const noonElevationDeg = (latDeg, declDeg) => 90 - Math.abs(latDeg - declDeg);

  /** Latitudes that the tilt defines. */
  const circles = (obliquity) => ({ tropic: obliquity, polar: 90 - obliquity });

  /** Latitude poleward of which the Sun does not set (sign follows the declination). */
  const midnightSunLatitude = (declDeg) => (declDeg === 0 ? null : Math.sign(declDeg) * (90 - Math.abs(declDeg)));

  /** "Jun 21" for a day-of-year. */
  function dateLabel(doy, year) {
    const d = new Date(0); d.setUTCFullYear(year == null ? 2025 : Math.floor(year), 0, Math.round(doy)); d.setUTCHours(12);
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
  }

  /** Preset closest to a day-of-year (within `tolerance` days), or null. */
  function nearestPreset(presets, doy, tolerance) {
    let best = null;
    presets.forEach((p) => { const d = Math.abs(p.day - doy); if (d <= (tolerance == null ? 0 : tolerance) && (!best || d < Math.abs(best.day - doy))) best = p; });
    return best;
  }

  return { obliquityDeg, isLeap, daysInYear, daysSinceJ2000, eclipticLongitude, solarDeclinationDeg, daylight, noonElevationDeg, circles, midnightSunLatitude, dateLabel, nearestPreset };
});

/* ---- js/core/countries.js ---- */
/**
 * Earth Axis Explorer: country index over Natural Earth admin-0 GeoJSON features.
 * Pure: normalises feature properties, computes a label point for "fly to", ranks search hits.
 */
JB.module('pg.earthAxis.CountryIndex', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');
  const valid = (v) => v && v !== '-99' && v !== -99;

  /** Plain record for one GeoJSON feature. */
  function normalise(feature) {
    const p = (feature && feature.properties) || {};
    const name = p.ADMIN || p.NAME || p.name || 'Unknown';
    const iso = [p.ISO_A3, p.ISO_A3_EH, p.ADM0_A3, p.iso_a3].find(valid) || 'N/A';
    const c = (Number.isFinite(p.LABEL_Y) && Number.isFinite(p.LABEL_X)) ? { lat: p.LABEL_Y, lng: p.LABEL_X } : geo.geometryCentroid(feature && feature.geometry);
    return {
      name, iso,
      continent: p.CONTINENT || null,
      subregion: p.SUBREGION || null,
      population: Number.isFinite(p.POP_EST) ? p.POP_EST : null,
      center: c || { lat: 0, lng: 0 },
      feature,
    };
  }

  class CountryIndex {
    constructor(features) {
      this.items = (features || []).map(normalise).sort((a, b) => a.name.localeCompare(b.name));
      this._byIso = new Map(this.items.map((c) => [c.iso, c]));
    }
    get size() { return this.items.length; }
    byIso(iso) { return this._byIso.get(String(iso || '').toUpperCase()) || null; }
    byFeature(feature) { return this.items.find((c) => c.feature === feature) || null; }

    /** Ranked matches on name or ISO code: exact ISO, name prefix, word prefix, then substring. */
    search(query, limit) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return [];
      const scored = [];
      this.items.forEach((c) => {
        const n = c.name.toLowerCase(), iso = c.iso.toLowerCase();
        let s = -1;
        if (iso === q) s = 0;
        else if (n === q) s = 0;
        else if (n.startsWith(q)) s = 1;
        else if (n.split(/[\s\-().,']+/).some((w) => w.startsWith(q))) s = 2;
        else if (iso.startsWith(q)) s = 3;
        else if (n.includes(q)) s = 4;
        if (s >= 0) scored.push({ c, s });
      });
      scored.sort((a, b) => a.s - b.s || a.c.name.localeCompare(b.c.name));
      return scored.slice(0, limit || 8).map((x) => x.c);
    }
  }
  CountryIndex.normalise = normalise;
  return CountryIndex;
});

/* ---- js/core/format.js ---- */
/**
 * Earth Axis Explorer: display formatting for coordinates and quantities. Pure.
 */
JB.module('pg.earthAxis.format', () => {
  const fixed = (v, dp) => (Math.round(v * 10 ** dp) / 10 ** dp).toFixed(dp);
  const lat = (v, dp) => fixed(Math.abs(v), dp == null ? 1 : dp) + '°' + (v >= 0 ? 'N' : 'S');
  const lng = (v, dp) => fixed(Math.abs(v), dp == null ? 1 : dp) + '°' + (v >= 0 ? 'E' : 'W');
  const latLng = (p, dp) => lat(p.lat, dp) + ' ' + lng(p.lng, dp);
  const int = (v) => Math.round(v).toLocaleString('en-US');
  /** 13.6 -> "13 h 36 m" */
  function hours(h) {
    const total = Math.round(h * 60);
    return Math.floor(total / 60) + ' h ' + String(total % 60).padStart(2, '0') + ' m';
  }
  /** Signed degrees with a direction word: +2.4 -> "2.4° E", -3 -> "3.0° W". */
  const bearing = (v, dp) => (v == null ? 'n/a' : fixed(Math.abs(v), dp == null ? 1 : dp) + '° ' + (Math.abs(v) < 0.05 ? '' : v > 0 ? 'E' : 'W')).trim();
  const signedDeg = (v, dp) => (v > 0 ? '+' : v < 0 ? '−' : '') + fixed(Math.abs(v), dp == null ? 1 : dp) + '°';
  /** Original HUD format: "LAT: 11.1 LNG: 78.7 ALT: 2.0" */
  const hud = (o) => 'LAT: ' + fixed(o.lat, 1) + ' LNG: ' + fixed(o.lng, 1) + ' ALT: ' + fixed(o.altitude || 0, 1);
  return { fixed, lat, lng, latLng, int, hours, bearing, signedDeg, hud };
});

/* ---- js/core/explorer/snapshot.js ---- */
/** Everything the panels show for one moment. */
JB.module('pg.earthAxis.parts.ExplorerSnapshot', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const geo = JB.require('pg.earthAxis.geo');
  const drift = JB.require('pg.earthAxis.drift');
  const sun = JB.require('pg.earthAxis.sun');

  class ExplorerSnapshot extends Emitter {
    /** Position of a place for the current (or given) year; magnetic poles move with time. */
    placePosition(place, year) {
      const p = typeof place === 'string' ? this.places.byId(place) : place;
      if (!p) return null;
      if (p.dynamic) { const q = drift.poleAt(this.poles[p.dynamic], year == null ? this.state.year : year); return { lat: q.lat, lng: q.lng }; }
      return { lat: p.lat, lng: p.lng };
    }

    /** Everything the readouts need, computed from the current state. */
    snapshot() {
      const s = this.state, R = this.R;
      const nPos = drift.poleAt(this.poles.north, s.year);
      const sPos = drift.poleAt(this.poles.south, s.year);
      const obliquity = sun.obliquityDeg(s.year);
      const decl = sun.solarDeclinationDeg(s.day, Math.floor(s.year));
      const o = s.observer;
      const light = sun.daylight(o.lat, decl);
      return {
        year: s.year,
        yearInt: Math.round(s.year),
        day: s.day,
        date: sun.dateLabel(s.day), // day-of-year is labelled on a common (non-leap) calendar so presets read the same every year
        obliquity,
        subsolarLat: decl,
        circles: sun.circles(obliquity),
        midnightSunLat: sun.midnightSunLatitude(decl),
        early: this._early,
        north: { lat: nPos.lat, lng: nPos.lng, offsetKm: drift.offsetFromGeoKm(this.poles.north, s.year, R), speed: drift.speedKmPerYear(this.poles.north, s.year, R), colatDeg: 90 - nPos.lat },
        south: { lat: sPos.lat, lng: sPos.lng, offsetKm: drift.offsetFromGeoKm(this.poles.south, s.year, R), speed: drift.speedKmPerYear(this.poles.south, s.year, R), colatDeg: 90 + sPos.lat },
        observer: {
          lat: o.lat, lng: o.lng, altitude: o.altitude,
          distGeoN: geo.greatCircleKm(o, { lat: 90, lng: 0 }, R),
          speedKmh: Math.max(0, geo.surfaceSpeedKmh(o.lat, this.eqSpeed)),
          distMagN: geo.greatCircleKm(o, nPos, R),
          declination: geo.declinationApprox(o, nPos),
          daylightHours: light.hours,
          phenomenon: light.kind,
          noonElevation: sun.noonElevationDeg(o.lat, decl),
        },
      };
    }

    /** Text for the "Magnetic Drift Update" card. */
    driftText(template, snap) {
      const sn = snap || this.snapshot();
      return String(template).replace('{year}', String(sn.yearInt)).replace('{speed}', String(Math.round(sn.north.speed))).replace('{early}', String(Math.round(sn.early)));
    }
  }

  return ExplorerSnapshot;
});

/* ---- js/core/explorer.js ---- */
/**
 * Earth Axis Explorer: the application state and every derived number the UI shows.
 * DOM-free. Views subscribe to 'change' and render `snapshot()`; nothing here knows
 * whether the renderer is a WebGL globe or the 2D polar map.
 *
 *   const ex = new Explorer({ poles, places, config });
 *   ex.on('change', ({ changed, state }) => ...);
 *   ex.set({ year: 1990, observer: { lat: 60, lng: 10, altitude: 2 } });
 *   ex.snapshot()   // { year, obliquity, subsolarLat, north: {...}, observer: {...}, ... }
 */
JB.module('pg.earthAxis.Explorer', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');
  const drift = JB.require('pg.earthAxis.drift');
  const ExplorerSnapshot = JB.require('pg.earthAxis.parts.ExplorerSnapshot');

  const KEYS = ['year', 'day', 'observer', 'selected', 'country'];
  const samePoint = (a, b) => a && b && Math.abs(a.lat - b.lat) < 1e-9 && Math.abs(a.lng - b.lng) < 1e-9 && Math.abs((a.altitude || 0) - (b.altitude || 0)) < 1e-9;

  class Explorer extends ExplorerSnapshot {
    constructor(opts) {
      super();
      const o = opts || {};
      this.poles = o.poles; this.places = o.places; this.config = o.config || {};
      this.R = this.config.EARTH_RADIUS_KM || geo.R_KM;
      this.eqSpeed = this.config.EQUATORIAL_SPEED_KMH || 1670;
      const home = (this.places && this.places.HOME_VIEW) || { lat: 0, lng: 0, altitude: 2 };
      this.state = {
        year: o.year != null ? o.year : this.poles.TO,
        day: o.day != null ? o.day : 172,
        observer: Object.assign({}, o.observer || home),
        selected: null,
        country: null,
      };
      this._early = drift.averageSpeedKmPerYear(this.poles.north, 1900, 1970, this.R);
    }

    /** Apply a partial update; emits 'change' with the list of keys that really changed. */
    set(patch) {
      const changed = [];
      KEYS.forEach((k) => {
        if (!patch || !(k in patch)) return;
        let v = patch[k];
        if (k === 'year') v = Math.max(this.poles.FROM, Math.min(this.poles.TO, Number(v)));
        if (k === 'day') v = Math.max(1, Math.min(365, Math.round(Number(v))));
        if (k === 'observer') {
          v = { lat: Math.max(-90, Math.min(90, v.lat)), lng: geo.normLng(v.lng), altitude: v.altitude == null ? this.state.observer.altitude : v.altitude };
          if (samePoint(v, this.state.observer)) return;
        } else if (v === this.state[k]) return;
        this.state[k] = v;
        changed.push(k);
      });
      if (changed.length) this.emit('change', { changed, state: this.state });
      return changed;
    }
  }
  Explorer.KEYS = KEYS;
  return Explorer;
});

/* ---- js/ui/loader.js ---- */
/**
 * Earth Axis Explorer: resilient loading of third-party assets.
 * Every asset has an ordered list of pinned mirrors; each is tried with a timeout
 * before the next. Callers get a Promise that rejects only when all mirrors fail,
 * so the page can fall back to its 2D view instead of breaking.
 */
JB.module('pg.earthAxis.loader', () => {
  const pending = new Map();

  /** True when the browser can create a WebGL context. */
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
      const ok = !!gl;
      if (gl && gl.getExtension('WEBGL_lose_context')) gl.getExtension('WEBGL_lose_context').loseContext();
      return ok;
    } catch (e) { return false; }
  }

  function withTimeout(promise, ms, what) {
    let t = 0;
    return Promise.race([
      promise.finally(() => clearTimeout(t)),
      new Promise((_, reject) => { t = setTimeout(() => reject(new Error('Timed out loading ' + what)), ms); }),
    ]);
  }

  /** Try each mirror in turn; resolves with { value, url }. */
  async function firstOf(urls, attempt, ms) {
    let last = null;
    for (const url of urls) {
      try { return { value: await withTimeout(attempt(url), ms || 20000, url), url }; } catch (e) { last = e; }
    }
    throw last || new Error('No mirrors');
  }

  /** Load a classic script once. `ready()` decides success (e.g. () => window.Globe). */
  function script(urls, ready, ms) {
    if (ready && ready()) return Promise.resolve({ value: ready(), url: null });
    const key = urls.join('|');
    if (pending.has(key)) return pending.get(key);
    const p = firstOf(urls, (url) => new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = () => (ready && !ready() ? reject(new Error('Script loaded without its global: ' + url)) : resolve(ready ? ready() : true));
      s.onerror = () => { s.remove(); reject(new Error('Failed to load ' + url)); };
      document.head.appendChild(s);
    }), ms);
    pending.set(key, p);
    p.catch(() => pending.delete(key));
    return p;
  }

  /** First image URL that loads (CORS-enabled so WebGL can sample it and the cache is reused). */
  function image(urls, ms) {
    return firstOf(urls, (url) => new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(url);
      img.onerror = () => reject(new Error('Failed to load ' + url));
      img.src = url;
    }), ms).then((r) => r.url);
  }

  /** First JSON document that loads. */
  function json(urls, ms) {
    return firstOf(urls, (url) => fetch(url, { mode: 'cors' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url); return r.json(); }), ms);
  }

  return { hasWebGL, script, image, json, firstOf };
});

/* ---- js/ui/controls/seg.js ---- */
/** Segmented control with a sliding thumb. */
JB.module('pg.earthAxis.parts.ControlsSeg', (JB) => {
  const Component = JB.require('core.Component');

  class Seg extends Component {
    init() {
      this.buttons = Array.from(this.el.querySelectorAll('button[data-value]'));
      this.thumb = this.el.querySelector('.jb-seg-thumb') || JB.dom.h('span', { class: 'jb-seg-thumb', 'aria-hidden': 'true' });
      if (!this.thumb.parentNode) this.el.prepend(this.thumb);
      const on = this.buttons.find((b) => b.getAttribute('aria-pressed') === 'true') || this.buttons[0];
      this.value = on ? on.dataset.value : null;
      this.listen(this.el, 'click', 'button[data-value]', (e, b) => { if (!b.disabled) this.set(b.dataset.value); });
      if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(() => this.place())).observe(this.el);
      this.set(this.value, true);
    }
    set(v, silent) {
      const b = v == null ? null : this.buttons.find((x) => x.dataset.value === String(v));
      if (!b) { // no matching option (e.g. a custom day): clear the selection
        const had = this.value != null;
        this.value = null;
        this.buttons.forEach((x) => x.setAttribute('aria-pressed', 'false'));
        this.place();
        return had;
      }
      const changed = this.value !== b.dataset.value;
      this.value = b.dataset.value;
      this.buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      this.place();
      if (changed && !silent) this.emit('change', this.value);
      return changed;
    }
    place() {
      const b = this.buttons.find((x) => x.dataset.value === this.value);
      if (!b || !b.offsetWidth) { this.thumb.style.opacity = '0'; return; }
      this.thumb.style.opacity = '1';
      this.thumb.style.width = b.offsetWidth + 'px';
      this.thumb.style.transform = 'translateX(' + (b.offsetLeft - 3) + 'px)';
    }
  }

  return { Seg };
});

/* ---- js/ui/controls/readouts.js ---- */
/** Numbers that glide to their next value. */
JB.module('pg.earthAxis.parts.ControlsReadouts', (JB) => {
  const Component = JB.require('core.Component');
  const { ease } = JB.require('math');

  /**
   * Readouts: <b data-out="distN"></b> elements inside `el`.
   *   new Readouts(el, { formats: { distN: (v) => fmt.int(v) + ' km' } })
   *   readouts.update({ distN: 4321 }, { animate: true, pop: true })
   */
  class Readouts extends Component {
    static defaults = { formats: {}, duration: 520, reduced: false };
    init() {
      this.cells = {};
      this.el.querySelectorAll('[data-out]').forEach((n) => { this.cells[n.dataset.out] = { el: n, v: null, from: 0, to: 0, t0: 0, run: false }; });
      this.every(() => this.frame());
    }
    text(key, v) { const f = this.opts.formats[key]; return f ? f(v) : String(v); }
    update(values, o) {
      const opts = o || {};
      const now = performance.now();
      Object.keys(values).forEach((k) => {
        const c = this.cells[k];
        if (!c) return;
        const v = values[k];
        const numeric = typeof v === 'number' && Number.isFinite(v) && typeof c.v === 'number';
        const shown = c.el.textContent;
        if (opts.animate && numeric && !this.opts.reduced && c.v !== v) {
          c.from = c.run ? c.cur : c.v; c.to = v; c.t0 = now; c.run = true;
        } else {
          c.run = false;
          c.el.textContent = this.text(k, v);
        }
        c.v = v;
        if (opts.pop && shown !== this.text(k, v)) JB.dom.replay(c.el, 'ea-pop');
      });
    }
    frame() {
      const now = performance.now();
      Object.keys(this.cells).forEach((k) => {
        const c = this.cells[k];
        if (!c.run) return;
        const t = Math.min(1, (now - c.t0) / this.opts.duration);
        c.cur = c.from + (c.to - c.from) * ease.outCubic(t);
        c.el.textContent = this.text(k, t >= 1 ? c.to : c.cur);
        if (t >= 1) c.run = false;
      });
    }
    value(key) { return this.cells[key] ? this.cells[key].v : undefined; }
  }

  return { Readouts };
});

/* ---- js/ui/controls/sparkline.js ---- */
/** A small line chart with a marker. */
JB.module('pg.earthAxis.parts.ControlsSparkline', (JB) => {
  const Component = JB.require('core.Component');

  const NS = 'http://www.w3.org/2000/svg';

  class Sparkline extends Component {
    static defaults = { width: 240, height: 56, pad: 4 };
    init() {
      const { width: W, height: H } = this.opts;
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      this.svg.setAttribute('preserveAspectRatio', 'none');
      this.svg.setAttribute('class', 'ea-spark-svg');
      this.svg.setAttribute('aria-hidden', 'true');
      this.svg.innerHTML = '<path class="area"/><path class="line"/><line class="cursor" y1="0" y2="' + H + '"/>';
      this.plot = JB.dom.h('div', { class: 'ea-spark-plot' });
      this.plot.appendChild(this.svg);
      this.dot = JB.dom.h('i', { class: 'ea-spark-dot', 'aria-hidden': 'true' });
      this.plot.appendChild(this.dot);
      this.el.prepend(this.plot);
    }
    /** @param points [{ year, v }] */
    set(points) {
      const { width: W, height: H, pad } = this.opts;
      this.points = points;
      this.x0 = points[0].year; this.x1 = points[points.length - 1].year;
      this.max = Math.max.apply(null, points.map((p) => p.v)) * 1.1 || 1;
      const X = (y) => ((y - this.x0) / (this.x1 - this.x0 || 1)) * W;
      const Y = (v) => H - pad - (v / this.max) * (H - pad * 2);
      this.X = X; this.Y = Y;
      const d = points.map((p, i) => (i ? 'L' : 'M') + X(p.year).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('');
      this.svg.querySelector('.line').setAttribute('d', d);
      this.svg.querySelector('.area').setAttribute('d', d + 'L' + W + ' ' + H + 'L0 ' + H + 'Z');
    }
    mark(year, v) {
      if (!this.points) return;
      const { width: W, height: H } = this.opts;
      const x = this.X(Math.max(this.x0, Math.min(this.x1, year)));
      const c = this.svg.querySelector('.cursor');
      c.setAttribute('x1', x); c.setAttribute('x2', x);
      this.dot.style.left = (x / W) * 100 + '%';
      this.dot.style.top = (this.Y(v) / H) * 100 + '%';
    }
  }

  return { Sparkline };
});

/* ---- js/ui/controls.js ---- */
/**
 * Earth Axis Explorer: small reusable UI primitives.
 *   Seg        a .jb-seg segmented control with an animated thumb (emits 'change')
 *   Readouts   live numbers that tween to new values and "pop" on discrete changes
 *   Sparkline  an SVG line of a series with a marker that follows the current year
 */
JB.module('pg.earthAxis.controls', (JB) => {
  const { Seg } = JB.require('pg.earthAxis.parts.ControlsSeg');
  const { Readouts } = JB.require('pg.earthAxis.parts.ControlsReadouts');
  const { Sparkline } = JB.require('pg.earthAxis.parts.ControlsSparkline');

  return { Seg, Readouts, Sparkline };
});

/* ---- js/ui/globe-view/kit.js ---- */
/** Shared by the parts of globe-view.js. */
JB.module('pg.earthAxis.parts.GlobeViewKit', () => {
  /** "#ff52bd" -> "rgba(255,82,189,a)" (tokens are hex). */
  function rgba(hex, a) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
    if (!m) return hex;
    return 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + a + ')';
  }

  return { rgba };
});

/* ---- js/ui/globe-view/start.js ---- */
/** Loading globe.gl and building the globe. */
JB.module('pg.earthAxis.parts.GlobeViewStart', (JB) => {
  const Component = JB.require('core.Component');
  const geo = JB.require('pg.earthAxis.geo');
  const { rgba } = JB.require('pg.earthAxis.parts.GlobeViewKit');

  const TOKENS = ['--jb-blue', '--jb-pink', '--jb-success', '--jb-warning', '--jb-info', '--jb-text', '--jb-muted'];

  class GlobeViewStart extends Component {
    /** Colours come from design tokens on the (always dark) stage. */
    readPalette() {
      const cs = getComputedStyle(this.opts.paletteFrom || this.el);
      const v = (k) => cs.getPropertyValue(k).trim();
      const P = {};
      TOKENS.forEach((k) => { P[k] = v(k); });
      this.palette = P;
      return P;
    }

    build(surface, bump, sky) {
      const P = this.palette, o = this.opts, L = this.layers;
      const g = new window.Globe(this.el, { animateIn: !o.reduced, waitForGlobeReady: true, rendererConfig: { antialias: true, alpha: true } });
      this.g = g;
      g.width(this.el.clientWidth || 600).height(this.el.clientHeight || 400)
        .backgroundColor('rgba(0,0,0,0)')
        .globeImageUrl(surface)
        .showAtmosphere(L.atmosphere).atmosphereColor(P['--jb-info'] || 'lightskyblue').atmosphereAltitude(0.17)
        .showGraticules(L.graticule)
        // points of interest (geographic, magnetic, observation zone)
        .pointLat('lat').pointLng('lng').pointColor('color').pointAltitude('alt').pointRadius('r')
        .pointsMerge(false).pointsTransitionDuration(0)
        .pointLabel((d) => this.tipHTML(d.name, d.sub))
        .onPointClick((d) => this.emit('place', d.id))
        .onPointHover((d) => { this.el.style.cursor = d ? 'pointer' : ''; })
        .labelLat('lat').labelLng('lng').labelText('name').labelColor('color').labelSize(1.5).labelDotRadius(0.5)
        .labelAltitude(0.012).labelResolution(2).labelsTransitionDuration(0)
        .onLabelClick((d) => this.emit('place', d.id))
        // drift trails, tilt circles, offset arcs
        .pathPoints('points').pathColor('color').pathStroke('stroke').pathLabel('label')
        .pathDashLength('dash').pathDashGap('gap').pathDashAnimateTime('anim').pathTransitionDuration(0)
        // selection pulses
        .ringColor((d) => (t) => rgba(d.color, Math.max(0, 1 - t)))
        .ringMaxRadius('max').ringPropagationSpeed('speed').ringRepeatPeriod('period')
        // countries
        .polygonSideColor(() => 'rgba(0,0,0,0)')
        .polygonsTransitionDuration(o.reduced ? 0 : 300)
        .polygonLabel((d) => { const p = d.properties || {}; return this.tipHTML(p.ADMIN || p.NAME || p.name, [p.ISO_A3 !== '-99' ? p.ISO_A3 : p.ADM0_A3, p.CONTINENT].filter(Boolean).join(' · ') + ' · click for insight'); })
        .onPolygonClick((d) => this.emit('country', d))
        .onPolygonHover((d) => { this.hoverFeature = d || null; this.el.style.cursor = d ? 'pointer' : ''; this.paintCountries(); })
        .onGlobeReady(() => { this.status = 'ready'; this.emit('ready', g); });
      if (bump) g.bumpImageUrl(bump);
      if (sky) g.backgroundImageUrl(sky);
      this.paintCountries();

      const controls = g.controls();
      controls.autoRotate = L.rotate && !o.reduced;
      controls.autoRotateSpeed = o.config.autoRotateSpeed;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      if (L.rotate && o.reduced) this.layers.rotate = false;

      // follow the container size
      if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(() => this.resize())).observe(this.el);
      // a user drag/zoom ends any temporary auto-rotate suspension
      this.listen(this.el, 'pointerdown', () => { this._suspendUntil = 0; });

      // point-of-view polling: cheap, and also catches programmatic fly-tos
      let acc = 0, last = '';
      this.every((dt) => {
        if (!this.g || this.hidden) return;
        acc += dt;
        if (acc < 0.1) return;
        acc = 0;
        const p = g.pointOfView();
        const key = p.lat.toFixed(2) + ',' + p.lng.toFixed(2) + ',' + p.altitude.toFixed(2);
        if (key !== last) { last = key; this.emit('pov', { lat: p.lat, lng: geo.normLng(p.lng), altitude: p.altitude }); }
        const c = g.controls();
        const want = this.layers.rotate && Date.now() > this._suspendUntil;
        if (c.autoRotate !== want) c.autoRotate = want;
      });
      this.addCleanup(() => { try { g.pauseAnimation(); if (g._destructor) g._destructor(); } catch (e) { /* ignore */ } this.g = null; });
      if (this.snap) this.flush();
    }
  }

  return GlobeViewStart;
});

/* ---- js/ui/globe-view/load.js ---- */
/** Loading the library and naming what is under the pointer. */
JB.module('pg.earthAxis.parts.GlobeViewLoad', (JB) => {
  const { esc } = JB.require('dom');
  const loader = JB.require('pg.earthAxis.loader');
  const GlobeViewStart = JB.require('pg.earthAxis.parts.GlobeViewStart');

  class GlobeViewLoad extends GlobeViewStart {
    /** Check WebGL, load the pinned library + textures, then build the scene. */
    async start(theme) {
      const { config } = this.opts;
      this.status = 'loading';
      if (!loader.hasWebGL()) throw new Error('WebGL is not available in this browser');
      await loader.script(config.libs.globe, () => (typeof window.Globe === 'function' ? window.Globe : null), config.loadTimeoutMs);
      const T = config.textures;
      const [surface, bump, sky] = await Promise.all([
        loader.image(theme === 'dark' ? T.night : T.day, config.loadTimeoutMs),
        loader.image(T.bump, config.loadTimeoutMs).catch(() => null),
        loader.image(T.sky, config.loadTimeoutMs).catch(() => null),
      ]);
      if (!this.mounted) return null;
      this.build(surface, bump, sky);
      return this.g;
    }

    tipHTML(title, sub) {
      return '<div class="ea-gtip"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    }
  }

  return GlobeViewLoad;
});

/* ---- js/ui/globe-view/camera.js ---- */
/** Moving the camera. */
JB.module('pg.earthAxis.parts.GlobeViewCamera', (JB) => {
  const GlobeViewLoad = JB.require('pg.earthAxis.parts.GlobeViewLoad');

  class GlobeViewCamera extends GlobeViewLoad {
    resize() {
      if (!this.g) return;
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (w && h) this.g.width(w).height(h);
    }

    /** Hide/show (e.g. while the polar map is in front): pauses the render loop. */
    setHidden(hidden) {
      this.hidden = hidden;
      if (!this.g) return;
      if (hidden) this.g.pauseAnimation(); else { this.g.resumeAnimation(); this.resize(); }
    }

    pov() { return this.g ? this.g.pointOfView() : null; }

    /** Smooth camera flight. Auto-rotation waits until the flight (plus a pause to read) is over. */
    flyTo(p, altitude, ms) {
      if (!this.g) return;
      const dur = this.opts.reduced ? 0 : ms == null ? this.opts.config.flyMs : ms;
      this._suspendUntil = Date.now() + dur + 6000;
      this.g.controls().autoRotate = false;
      this.g.pointOfView({ lat: Math.max(-89.4, Math.min(89.4, p.lat)), lng: p.lng, altitude: altitude == null ? this.g.pointOfView().altitude : altitude }, dur);
    }

    zoomBy(factor) {
      if (!this.g) return;
      const p = this.g.pointOfView();
      this.g.pointOfView({ altitude: Math.max(0.35, Math.min(6, p.altitude * factor)) }, this.opts.reduced ? 0 : 450);
    }

    pulse(p, color) {
      if (!this.g || this.opts.reduced) return;
      this.g.ringsData([{ lat: p.lat, lng: p.lng, color: color || this.palette['--jb-pink'], max: 7, speed: 4, period: 650 }]);
      clearTimeout(this._pulseT);
      this._pulseT = this.later(() => this.g && this.g.ringsData([]), 2400);
    }
  }

  return GlobeViewCamera;
});

/* ---- js/ui/globe-view/layers.js ---- */
/** Textures, layers and countries. */
JB.module('pg.earthAxis.parts.GlobeViewLayers', (JB) => {
  const loader = JB.require('pg.earthAxis.loader');
  const { rgba } = JB.require('pg.earthAxis.parts.GlobeViewKit');
  const GlobeViewCamera = JB.require('pg.earthAxis.parts.GlobeViewCamera');

  class GlobeViewLayers extends GlobeViewCamera {
    setTexture(theme) {
      if (!this.g) return Promise.resolve(null);
      const T = this.opts.config.textures;
      return loader.image(theme === 'dark' ? T.night : T.day, this.opts.config.loadTimeoutMs).then((url) => { if (this.g) this.g.globeImageUrl(url); return url; }).catch(() => null);
    }

    setLayer(name, on) {
      this.layers[name] = !!on;
      if (!this.g) return;
      if (name === 'atmosphere') this.g.showAtmosphere(!!on);
      else if (name === 'graticule') this.g.showGraticules(!!on);
      else if (name === 'rotate') { this._suspendUntil = 0; this.g.controls().autoRotate = !!on; }
      else if (name === 'borders') this.g.polygonsData(on ? this.features : []);
      else this.flush();
    }

    setCountries(features) { this.features = features || []; if (this.g) this.g.polygonsData(this.layers.borders ? this.features : []); }
    selectCountry(feature) { this.countryFeature = feature || null; this.paintCountries(); }

    paintCountries() {
      if (!this.g) return;
      const P = this.palette, hov = this.hoverFeature, sel = this.countryFeature;
      this.g.polygonCapColor((d) => (d === sel ? rgba(P['--jb-pink'], 0.32) : d === hov ? rgba(P['--jb-blue'], 0.3) : rgba(P['--jb-blue'], 0.1)))
        .polygonStrokeColor((d) => (d === sel ? rgba(P['--jb-pink'], 0.9) : d === hov ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.1)'))
        .polygonAltitude((d) => (d === sel ? 0.016 : d === hov ? 0.012 : 0.006));
    }
  }

  return GlobeViewLayers;
});

/* ---- js/ui/globe-view.js ---- */
/**
 * GlobeView: the WebGL renderer (globe.gl, pinned). A thin adapter: it receives an
 * Explorer snapshot through render() and turns it into globe.gl layers, and it reports
 * user intent outward as events. It never computes science itself.
 *
 * Events: ready, fail(error), pov({lat,lng,altitude}), place(id), country(feature)
 */
JB.module('pg.earthAxis.GlobeView', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');
  const drift = JB.require('pg.earthAxis.drift');
  const fmt = JB.require('pg.earthAxis.format');
  const { rgba } = JB.require('pg.earthAxis.parts.GlobeViewKit');
  const GlobeViewLayers = JB.require('pg.earthAxis.parts.GlobeViewLayers');

  const LAYERS = { atmosphere: true, rotate: true, borders: true, trail: true, circles: true, graticule: false, labels: true };

  /** Mix a hex colour toward black (t = 0..1) without transparency (fat lines need opaque colours). */
  function shade(hex, t) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
    if (!m) return hex;
    const c = [m[1], m[2], m[3]].map((h) => Math.round(parseInt(h, 16) * (1 - t)).toString(16).padStart(2, '0'));
    return '#' + c.join('');
  }

  class GlobeView extends GlobeViewLayers {
    static defaults = { config: null, places: null, poles: null, reduced: false, layers: null, palette: null };
    static LAYERS = LAYERS;
    static rgba = rgba;

    init() {
      this.status = 'idle';
      this.layers = Object.assign({}, LAYERS, this.opts.layers);
      this.snap = null; this.span = null; this.selected = null;
      this.features = []; this.hoverFeature = null; this.countryFeature = null;
      this.g = null; this._rafId = 0; this._last = 0; this._suspendUntil = 0;
      this.readPalette();
    }

    /** Receive new state. Renders are coalesced to one per frame and throttled during playback. */
    render(snap, opts) {
      this.snap = snap;
      this.span = (opts && opts.span) || this.span;
      if (opts && 'selected' in opts) this.selected = opts.selected;
      if (!this.g || this._rafId) return;
      const wait = Math.max(0, 70 - (performance.now() - this._last));
      this._rafId = setTimeout(() => requestAnimationFrame(() => { this._rafId = 0; this.flush(); }), wait);
    }

    /** Rebuild the data layers from the latest snapshot. */
    flush() {
      const g = this.g, snap = this.snap;
      if (!g || !snap) return;
      this._last = performance.now();
      const P = this.palette, L = this.layers, places = this.opts.places.list;
      const pts = places.map((p) => {
        const pos = p.dynamic ? snap[p.dynamic] : p;
        const sub = p.dynamic ? 'Modelled ' + snap.yearInt + ' · ' + fmt.latLng(pos) : fmt.latLng(pos);
        return { id: p.id, name: p.name, sub, lat: pos.lat, lng: pos.lng, color: P[p.tone], r: p.id === this.selected ? 1.6 : 1.2, alt: p.id === this.selected ? 0.04 : 0.02 };
      });
      g.pointsData(pts);
      g.labelsData(L.labels ? pts : []);

      const paths = [];
      const anim = this.opts.reduced ? 0 : 5000;
      if (L.trail && this.span) {
        ['north', 'south'].forEach((h) => {
          const series = this.opts.poles[h];
          const tr = drift.trail(series, this.span.from, snap.year, snap.year - this.span.from > 200 ? 2 : 1);
          if (tr.length > 1) paths.push({ id: 'trail-' + h, points: tr.map((q) => [q.lat, q.lng]), color: [shade(P['--jb-pink'], 0.7), P['--jb-pink']], stroke: 0.35, dash: 1, gap: 0, anim: 0, label: this.tipHTML((h === 'north' ? 'North' : 'South') + ' magnetic pole drift', this.span.from + ' to ' + snap.yearInt) });
        });
        const n = snap.north;
        paths.push({ id: 'offset-n', points: geo.greatCirclePath({ lat: 90, lng: n.lng }, n, 12), color: P['--jb-text'], stroke: null, dash: 0.08, gap: 0.06, anim, label: this.tipHTML('Geographic to magnetic offset', fmt.int(n.offsetKm) + ' km') });
        const s = snap.south;
        paths.push({ id: 'offset-s', points: geo.greatCirclePath({ lat: -90, lng: s.lng }, s, 24), color: P['--jb-text'], stroke: null, dash: 0.04, gap: 0.03, anim, label: this.tipHTML('Geographic to magnetic offset', fmt.int(s.offsetKm) + ' km') });
      }
      if (L.circles) {
        const c = snap.circles;
        const circle = (id, lat, color, label, dash) => paths.push({ id, points: geo.latitudeCircle(lat, 3), color, stroke: null, dash: dash ? 0.012 : 1, gap: dash ? 0.008 : 0, anim: 0, label: this.tipHTML(label, fmt.lat(lat, 2)) });
        circle('arctic', c.polar, P['--jb-info'], 'Arctic Circle (90° − tilt)', true);
        circle('antarctic', -c.polar, P['--jb-info'], 'Antarctic Circle', true);
        circle('cancer', c.tropic, P['--jb-warning'], 'Tropic of Cancer (= tilt)', true);
        circle('capricorn', -c.tropic, P['--jb-warning'], 'Tropic of Capricorn', true);
        paths.push({ id: 'subsolar', points: geo.latitudeCircle(snap.subsolarLat, 3), color: P['--jb-warning'], stroke: 0.22, dash: 1, gap: 0, anim: 0, label: this.tipHTML('Sun overhead at noon on ' + snap.date, fmt.lat(snap.subsolarLat, 2)) });
      }
      g.pathsData(paths);
    }
  }
  return GlobeView;
});

/* ---- js/ui/polar-map/kit.js ---- */
/** Shared by the parts of polar-map.js. */
JB.module('pg.earthAxis.parts.PolarMapKit', () => {
  const NS = 'http://www.w3.org/2000/svg';
  const MAX_COLAT = 40;
  const S = 100; // svg units for r = 1

  const n2 = (v) => Math.round(v * 100) / 100;

  return { NS, MAX_COLAT, S, n2 };
});

/* ---- js/ui/polar-map/draw.js ---- */
/** Drawing the map. */
JB.module('pg.earthAxis.parts.PolarMapDraw', (JB) => {
  const Component = JB.require('core.Component');
  const drift = JB.require('pg.earthAxis.drift');
  const fmt = JB.require('pg.earthAxis.format');
  const { NS, MAX_COLAT, S, n2 } = JB.require('pg.earthAxis.parts.PolarMapKit');

  class PolarMapDraw extends Component {
    el$(tag, attrs, parent) {
      const e = document.createElementNS(NS, tag);
      Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
      (parent || this.svg).appendChild(e);
      return e;
    }

    drawStatic() {
      this.svg.innerHTML = '';
      const sgn = this.hemi === 'south' ? -1 : 1;
      this.el$('circle', { cx: 0, cy: 0, r: S, class: 'ea-map-disc' });
      const grid = this.el$('g', { class: 'ea-map-grid' });
      [10, 20, 30].forEach((c) => {
        this.el$('circle', { cx: 0, cy: 0, r: (c / MAX_COLAT) * S }, grid);
        const t = this.el$('text', { x: 2, y: -(c / MAX_COLAT) * S - 2, class: 'ea-map-lbl' }, grid);
        t.textContent = (90 - c) + '°' + (sgn > 0 ? 'N' : 'S');
      });
      for (let l = -150; l <= 180; l += 30) {
        const a = this.xy({ lat: sgn * (90 - MAX_COLAT), lng: l });
        this.el$('line', { x1: 0, y1: 0, x2: a.x, y2: a.y }, grid);
        const lab = this.xy({ lat: sgn * (90 - MAX_COLAT - 4.5), lng: l });
        const t = this.el$('text', { x: lab.x, y: lab.y, class: 'ea-map-lbl mer', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, grid);
        t.textContent = l === 0 ? '0°' : l === 180 ? '180°' : Math.abs(l) + '°' + (l > 0 ? 'E' : 'W');
      }
      this.circleEl = this.el$('circle', { cx: 0, cy: 0, r: 0, class: 'ea-map-polar' });
      this.dyn = this.el$('g', {});
      // geographic pole: fixed, at the centre
      const gp = this.el$('g', { class: 'ea-map-geo' });
      this.el$('circle', { cx: 0, cy: 0, r: 3.2 }, gp);
      this.el$('line', { x1: -7, y1: 0, x2: 7, y2: 0 }, gp);
      this.el$('line', { x1: 0, y1: -7, x2: 0, y2: 7 }, gp);
      const t = this.el$('text', { x: 6, y: 12, class: 'ea-map-tag geo' }, gp);
      t.textContent = 'Geographic ' + (sgn > 0 ? 'N' : 'S');
    }

    render(snap, opts) {
      this.snap = snap;
      if (opts && opts.span) this.span = opts.span;
      const span = this.span || { from: this.opts.poles.FROM, to: this.opts.poles.TO };
      const h = this.hemi, sgn = h === 'south' ? -1 : 1;
      const series = this.opts.poles[h];
      this.circleEl.setAttribute('r', n2(((90 - snap.circles.polar) / MAX_COLAT) * S));

      const g = this.dyn;
      g.innerHTML = '';
      // drift trail, faint for the past, bright for the recent
      const pts = drift.trail(series, span.from, snap.year, 1).map((p) => this.xy(p));
      if (pts.length > 1) {
        this.el$('polyline', { points: pts.map((p) => p.x + ',' + p.y).join(' '), class: 'ea-map-trail' }, g);
      }
      // milestone dots every 25 years (labels every 50)
      for (let y = Math.ceil(span.from / 25) * 25; y <= snap.year; y += 25) {
        const p = this.xy(drift.poleAt(series, y));
        this.el$('circle', { cx: p.x, cy: p.y, r: 1.6, class: 'ea-map-tick' }, g);
        if (y % 50 === 0) { const t = this.el$('text', { x: p.x + 3, y: p.y - 3, class: 'ea-map-year' }, g); t.textContent = y; }
      }
      // offset line geographic -> magnetic
      const mag = snap[h];
      const m = this.xy(mag);
      this.el$('line', { x1: 0, y1: 0, x2: m.x, y2: m.y, class: 'ea-map-offset' }, g);
      const halo = this.el$('circle', { cx: m.x, cy: m.y, r: 7, class: 'ea-map-mag-halo' }, g);
      halo.style.transformOrigin = m.x + 'px ' + m.y + 'px';
      this.el$('circle', { cx: m.x, cy: m.y, r: 3.6, class: 'ea-map-mag' }, g);
      const mt = this.el$('text', { x: m.x + 7, y: m.y + 3, class: 'ea-map-tag mag' }, g);
      mt.textContent = 'Magnetic ' + (sgn > 0 ? 'N' : 'S') + ' ' + snap.yearInt;

      // observer (green); clamp to the rim with an arrow when it is off the map
      const o = snap.observer;
      const op = this.xy(o);
      const off = op.r > 1;
      const k = off ? 1 / op.r : 1;
      const ox = n2(op.x * k), oy = n2(op.y * k);
      this.el$('circle', { cx: ox, cy: oy, r: off ? 2.6 : 3.4, class: 'ea-map-obs' + (off ? ' off' : '') }, g);
      const ot = this.el$('text', { x: ox, y: oy + (oy > 0 ? 11 : -6), class: 'ea-map-tag obs', 'text-anchor': 'middle' }, g);
      ot.textContent = off ? 'View ' + fmt.lat(o.lat) + ' (off map)' : 'View';

      this.svg.setAttribute('aria-label', 'Polar map of the ' + h + 'ern hemisphere: the ' + h + ' magnetic pole in ' + snap.yearInt + ' is at ' + fmt.latLng(mag) + ', ' + fmt.int(mag.offsetKm) + ' km from the geographic pole. Click the map to move the observation point.');
    }
  }

  return PolarMapDraw;
});

/* ---- js/ui/polar-map.js ---- */
/**
 * PolarMap: the 2D renderer. An azimuthal-equidistant SVG map centred on a geographic
 * pole that shows the magnetic pole's drift trail, the polar circle and the observer.
 * It is both an alternative view and the fallback when WebGL/the CDN is unavailable,
 * so it takes the same render(snapshot, opts) input as GlobeView.
 *
 * Events: pick({lat,lng}) when the map is clicked (sets the observer)
 */
JB.module('pg.earthAxis.PolarMap', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');
  const fmt = JB.require('pg.earthAxis.format');
  const { NS, MAX_COLAT, S, n2 } = JB.require('pg.earthAxis.parts.PolarMapKit');
  const PolarMapDraw = JB.require('pg.earthAxis.parts.PolarMapDraw');

  class PolarMap extends PolarMapDraw {
    static defaults = { poles: null, places: null };
    static MAX_COLAT = MAX_COLAT;

    init() {
      this.hemi = 'north';
      this.snap = null; this.span = null;
      this.el.innerHTML = '';
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('viewBox', '-118 -118 236 236');
      this.svg.setAttribute('class', 'ea-map-svg');
      this.svg.setAttribute('role', 'img');
      this.el.appendChild(this.svg);
      this.hover = JB.dom.h('div', { class: 'ea-map-hover jb-mono', 'aria-hidden': 'true' });
      this.el.appendChild(this.hover);
      this.listen(this.svg, 'click', (e) => { const p = this.eventToGeo(e); if (p) this.emit('pick', p); });
      this.listen(this.svg, 'pointermove', (e) => { const p = this.eventToGeo(e); this.hover.textContent = p ? fmt.latLng(p) : ''; this.hover.classList.toggle('on', !!p); });
      this.listen(this.svg, 'pointerleave', () => this.hover.classList.remove('on'));
      this.drawStatic();
    }

    setHemisphere(h) {
      if (h !== 'north' && h !== 'south') return;
      if (h === this.hemi) return;
      this.hemi = h;
      this.drawStatic();
      if (this.snap) this.render(this.snap);
    }

    xy(p) { const q = geo.polarProject(p, this.hemi, MAX_COLAT); return { x: n2(q.x * S), y: n2(q.y * S), r: q.r }; }

    eventToGeo(e) {
      const pt = this.svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const m = this.svg.getScreenCTM();
      if (!m) return null;
      const loc = pt.matrixTransform(m.inverse());
      const x = loc.x / S, y = loc.y / S;
      if (Math.hypot(x, y) > 1) return null;
      return geo.polarUnproject(x, y, this.hemi, MAX_COLAT);
    }
  }
  return PolarMap;
});

/* ---- js/ui/tilt-diagram.js ---- */
/**
 * TiltDiagram: side view of Earth with sunlight from the left. The spin axis leans
 * toward (or away from) the Sun by the subsolar latitude for the chosen date, so the
 * polar circle visibly sits fully in light (midnight sun) or dark (polar night).
 * Also marks the magnetic dip pole's angular offset from the spin axis for the year.
 */
JB.module('pg.earthAxis.TiltDiagram', (JB) => {
  const Component = JB.require('core.Component');
  const NS = 'http://www.w3.org/2000/svg';
  const R = 52;
  const RAD = Math.PI / 180;
  const n2 = (v) => Math.round(v * 100) / 100;

  class TiltDiagram extends Component {
    init() {
      this.el.innerHTML =
        '<svg viewBox="-120 -80 240 160" class="ea-tilt-svg" role="img" aria-label="Axial tilt diagram">' +
          '<defs><clipPath id="ea-tilt-clip"><circle r="' + R + '"/></clipPath></defs>' +
          '<g class="ea-tilt-rays">' + [-36, -18, 0, 18, 36].map((y) => '<line x1="-116" y1="' + y + '" x2="-' + (R + 10) + '" y2="' + y + '"/>').join('') + '</g>' +
          '<text x="-116" y="-46" class="ea-tilt-sun">SUN</text>' +
          '<line x1="-92" y1="0" x2="92" y2="0" class="ea-tilt-orbit"/>' +
          '<circle r="' + R + '" class="ea-tilt-earth"/>' +
          '<g clip-path="url(#ea-tilt-clip)"><rect x="0" y="-60" width="70" height="120" class="ea-tilt-night"/><g data-chords></g></g>' +
          '<g data-axis></g>' +
          '<line x1="0" y1="-70" x2="0" y2="70" class="ea-tilt-normal"/>' +
        '</svg>';
      this.chords = this.el.querySelector('[data-chords]');
      this.axis = this.el.querySelector('[data-axis]');
    }

    /** @param snap Explorer snapshot */
    render(snap) {
      const ε = snap.obliquity, δ = snap.subsolarLat, rot = -δ; // lean toward the Sun when δ > 0
      const chord = (lat, cls) => {
        const y = -R * Math.sin(lat * RAD), w = R * Math.cos(lat * RAD);
        return '<line x1="' + n2(-w) + '" y1="' + n2(y) + '" x2="' + n2(w) + '" y2="' + n2(y) + '" class="' + cls + '"/>';
      };
      const lines = [chord(0, 'eq'), chord(ε, 'tropic'), chord(-ε, 'tropic'), chord(90 - ε, 'polar'), chord(-(90 - ε), 'polar'), chord(snap.observer.lat, 'obs')];
      this.chords.setAttribute('transform', 'rotate(' + n2(rot) + ')');
      this.chords.innerHTML = lines.join('');
      const c = snap.north.colatDeg * RAD;
      const mx = R * Math.sin(c), my = -R * Math.cos(c);
      this.axis.setAttribute('transform', 'rotate(' + n2(rot) + ')');
      this.axis.innerHTML =
        '<line x1="0" y1="-' + (R + 16) + '" x2="0" y2="' + (R + 16) + '" class="ea-tilt-axis"/>' +
        '<circle cx="0" cy="-' + (R + 16) + '" r="2.4" class="ea-tilt-axis-cap"/>' +
        '<line x1="0" y1="0" x2="' + n2(mx * 1.25) + '" y2="' + n2(my * 1.25) + '" class="ea-tilt-mag"/>' +
        '<circle cx="' + n2(mx) + '" cy="' + n2(my) + '" r="3" class="ea-tilt-magdot"/>';
      this.el.querySelector('svg').setAttribute('aria-label', 'Side view: spin axis tilted ' + ε.toFixed(2) + '°, leaning ' + Math.abs(δ).toFixed(1) + '° ' + (δ >= 0 ? 'toward' : 'away from') + ' the Sun for the northern hemisphere on ' + snap.date + '. Magnetic north is ' + snap.north.colatDeg.toFixed(1) + '° from the spin axis.');
    }
  }
  return TiltDiagram;
});

/* ---- js/ui/timeline-bar.js ---- */
/**
 * TimelineBar: play/pause, year scrubber, milestones and playback speed for a
 * drift.Timeline engine. The engine owns time; this view only reflects and steers it.
 *
 * Events: scrub(year) while the user drags, milestone(m) when a marker is chosen
 */
JB.module('pg.earthAxis.TimelineBar', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, esc } = JB.require('dom');

  class TimelineBar extends Component {
    static defaults = { timeline: null, milestones: [] };

    init() {
      const tl = this.tl = this.opts.timeline;
      this.play = qs('[data-tl="play"]', this.el);
      this.range = qs('[data-tl="range"]', this.el);
      this.out = qs('[data-tl="year"]', this.el);
      this.marks = qs('[data-tl="marks"]', this.el);
      this.ends = qs('[data-tl="ends"]', this.el);
      this.listen(this.play, 'click', () => tl.toggle());
      this.listen(this.range, 'input', () => { tl.pause(); tl.setYear(Number(this.range.value)); this.emit('scrub', tl.year); });
      this.listen(this.marks, 'click', '[data-year]', (e, b) => { tl.pause(); tl.setYear(Number(b.dataset.year)); this.emit('milestone', this.opts.milestones.find((m) => String(m.year) === b.dataset.year)); });
      this.subscribe(tl, 'change', () => this.paintYear());
      this.subscribe(tl, 'play', () => this.paintPlay());
      this.subscribe(tl, 'pause', () => this.paintPlay());
      this.subscribe(tl, 'span', () => this.paintSpan());
      this.paintSpan();
      this.paintPlay();
    }

    paintSpan() {
      const tl = this.tl;
      this.range.min = tl.from; this.range.max = tl.to;
      this.ends.innerHTML = '<span>' + tl.from + '</span><span>' + Math.round((tl.from + tl.to) / 2) + '</span><span>' + tl.to + '</span>';
      this.marks.innerHTML = this.opts.milestones.filter((m) => m.year >= tl.from && m.year <= tl.to).map((m) => {
        const pct = ((m.year - tl.from) / (tl.to - tl.from)) * 100;
        return '<button type="button" class="ea-mark' + (pct > 50 ? ' end' : '') + '" data-year="' + m.year + '" style="--x:' + pct.toFixed(2) + '%" data-tip="' + esc(m.label) + '" data-tip-pos="up" aria-label="Jump to ' + esc(m.label) + '"></button>';
      }).join('');
      this.paintYear();
    }

    paintYear() {
      const tl = this.tl, y = Math.round(tl.year);
      if (Number(this.range.value) !== y) this.range.value = y;
      this.range.style.setProperty('--fill', (tl.progress * 100).toFixed(2) + '%');
      this.range.setAttribute('aria-valuetext', String(y));
      if (this.out.textContent !== String(y)) this.out.textContent = String(y);
      this.marks.querySelectorAll('[data-year]').forEach((b) => b.classList.toggle('past', Number(b.dataset.year) <= tl.year));
    }

    paintPlay() {
      const on = this.tl.playing;
      this.play.setAttribute('aria-pressed', String(on));
      this.play.setAttribute('aria-label', on ? 'Pause magnetic drift playback' : 'Play magnetic drift playback');
      this.play.dataset.tip = on ? 'Pause (Space)' : 'Play drift (Space)';
      this.play.innerHTML = '<i class="fa-solid ' + (on ? 'fa-pause' : 'fa-play') + '" aria-hidden="true"></i>';
      this.el.classList.toggle('is-playing', on);
    }
  }
  return TimelineBar;
});

/* ---- js/ui/territory-search.js ---- */
/**
 * TerritorySearch: accessible combobox over a CountryIndex ("Search Territory...").
 * Up to 8 ranked matches by name or ISO code; arrow keys, Enter and Escape; click
 * outside closes. Emits 'pick'(country record).
 */
JB.module('pg.earthAxis.TerritorySearch', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, esc } = JB.require('dom');

  class TerritorySearch extends Component {
    init() {
      this.input = qs('input', this.el);
      this.list = qs('[role="listbox"]', this.el);
      this.statuses = Array.from((this.el.closest('.jb-panel') || this.el).querySelectorAll('[data-status]'));
      this.index = null; this.hits = []; this.active = -1;
      this.setState('loading');
      this.listen(this.input, 'input', () => this.query());
      this.listen(this.input, 'focus', () => { if (this.input.value) this.query(); });
      this.listen(this.input, 'keydown', (e) => this.key(e));
      this.listen(this.list, 'mousedown', (e) => e.preventDefault()); // keep focus in the input
      this.listen(this.list, 'click', '[data-iso]', (e, li) => this.pick(this.hits[Number(li.dataset.i)]));
      this.listen(document, 'click', (e) => { if (!this.el.contains(e.target)) this.close(); });
    }

    setState(state, detail) {
      this.state = state;
      this.input.disabled = state !== 'ready';
      this.el.dataset.state = state;
      this.input.placeholder = state === 'ready' ? 'Search Territory...' : state === 'loading' ? 'Loading countries…' : 'Countries unavailable offline';
      const label = state === 'ready' ? detail + ' territories' : state === 'loading' ? 'Loading…' : 'Offline';
      this.statuses.forEach((n) => { n.textContent = label; });
    }

    setIndex(index) { this.index = index; this.setState('ready', index.size); }

    query() {
      if (!this.index) return;
      this.hits = this.index.search(this.input.value, 8);
      this.active = this.hits.length ? 0 : -1;
      this.paint();
    }

    paint() {
      const open = this.input.value.trim().length > 0;
      if (!open) { this.close(); return; }
      this.list.innerHTML = this.hits.length
        ? this.hits.map((c, i) => '<li role="option" id="ea-opt-' + i + '" data-i="' + i + '" data-iso="' + esc(c.iso) + '" aria-selected="' + (i === this.active) + '"><span>' + esc(c.name) + '</span><span class="jb-tag">' + esc(c.iso) + '</span></li>').join('')
        : '<li class="ea-noresult" aria-disabled="true">No territory matches “' + esc(this.input.value.trim()) + '”</li>';
      this.list.hidden = false;
      this.input.setAttribute('aria-expanded', 'true');
      if (this.active >= 0) this.input.setAttribute('aria-activedescendant', 'ea-opt-' + this.active); else this.input.removeAttribute('aria-activedescendant');
    }

    close() {
      this.list.hidden = true;
      this.input.setAttribute('aria-expanded', 'false');
      this.input.removeAttribute('aria-activedescendant');
    }

    key(e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!this.hits.length) return;
        e.preventDefault();
        const n = this.hits.length;
        this.active = (this.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
        this.paint();
        const li = this.list.querySelector('[aria-selected="true"]');
        if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (this.hits[this.active]) this.pick(this.hits[this.active]);
      } else if (e.key === 'Escape') {
        if (!this.list.hidden) { e.stopPropagation(); this.close(); } else this.input.blur();
      }
    }

    pick(c) {
      if (!c) return;
      this.input.value = c.name;
      this.close();
      this.emit('pick', c);
    }

    focus() { if (!this.input.disabled) { this.input.focus(); this.input.select(); } }
  }
  return TerritorySearch;
});

/* ---- js/ui/panels/kit.js ---- */
/** Shared by the parts of panels.js. */
JB.module('pg.earthAxis.parts.PanelsKit', () => {
  const posOf = (p, snap) => (p.dynamic ? snap[p.dynamic] : p);

  return { posOf };
});

/* ---- js/ui/panels/places.js ---- */
/** List of places. */
JB.module('pg.earthAxis.parts.PanelsPlaces', (JB) => {
  const Component = JB.require('core.Component');
  const { esc } = JB.require('dom');
  const fmt = JB.require('pg.earthAxis.format');
  const { posOf } = JB.require('pg.earthAxis.parts.PanelsKit');

  class PlaceList extends Component {
    static defaults = { places: null };
    init() {
      this.el.innerHTML = this.opts.places.list.map((p) =>
        '<li><button type="button" class="ea-place" data-place="' + p.id + '" aria-pressed="false" style="--c: var(' + p.tone + ')">' +
          '<span class="ea-place-ic"><i class="fa-solid ' + p.icon + '" aria-hidden="true"></i></span>' +
          '<span class="ea-place-txt"><b>' + esc(p.name) + '</b><small data-sub></small></span>' +
          '<kbd class="jb-kbd" aria-hidden="true">' + p.key + '</kbd>' +
        '</button></li>').join('');
      this.listen(this.el, 'click', '[data-place]', (e, b) => this.emit('select', b.dataset.place));
    }
    setSelected(id) { this.el.querySelectorAll('[data-place]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === id))); }
    update(snap) {
      this.opts.places.list.forEach((p) => {
        const s = this.el.querySelector('[data-place="' + p.id + '"] [data-sub]');
        const pos = posOf(p, snap);
        s.textContent = fmt.latLng(pos) + (p.dynamic ? ' · ' + snap.yearInt : '');
      });
    }
  }

  return { PlaceList };
});

/* ---- js/ui/panels/info.js ---- */
/** What the chosen place is. */
JB.module('pg.earthAxis.parts.PanelsInfo', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');
  const fmt = JB.require('pg.earthAxis.format');
  const geo = JB.require('pg.earthAxis.geo');
  const { posOf } = JB.require('pg.earthAxis.parts.PanelsKit');

  class InfoCard extends Component {
    static defaults = { places: null, prompt: '' };
    init() { this.place = null; this.render(null, null); }
    render(place, snap, opts) {
      const changed = place !== this.place;
      this.place = place;
      if (!place) {
        this.el.innerHTML = '<p class="ea-fact">' + esc(this.opts.prompt) + '</p>';
        return;
      }
      const pos = posOf(place, snap);
      let live = '';
      if (place.dynamic) {
        const h = snap[place.dynamic];
        live = '<dl class="ea-kv">' +
          '<div><dt>Modelled position, ' + snap.yearInt + '</dt><dd class="jb-mono">' + fmt.latLng(h, 2) + '</dd></div>' +
          '<div><dt>From the geographic pole</dt><dd class="jb-mono">' + fmt.int(h.offsetKm) + ' km</dd></div>' +
          '<div><dt>Drift speed</dt><dd class="jb-mono">' + fmt.fixed(h.speed, 1) + ' km/yr</dd></div>' +
          '<div><dt>2005 survey reference</dt><dd class="jb-mono">' + fmt.latLng(place.survey2005) + '</dd></div></dl>';
      } else if (place.type === 'geo') {
        const h = place.lat > 0 ? snap.north : snap.south;
        live = '<dl class="ea-kv"><div><dt>Coordinates</dt><dd class="jb-mono">' + fmt.lat(place.lat, 0) + '</dd></div>' +
          '<div><dt>Magnetic pole offset, ' + snap.yearInt + '</dt><dd class="jb-mono">' + fmt.int(h.offsetKm) + ' km</dd></div>' +
          '<div><dt>Sun on ' + esc(snap.date) + '</dt><dd>' + (Math.sign(place.lat) === Math.sign(snap.subsolarLat) ? 'Up all day (midnight sun)' : 'Below the horizon (polar night)') + '</dd></div></dl>';
      } else {
        const decl = geo.declinationApprox(pos, snap.north);
        live = '<dl class="ea-kv"><div><dt>Coordinates</dt><dd class="jb-mono">' + fmt.latLng(pos, 4) + '</dd></div>' +
          '<div><dt>To magnetic north, ' + snap.yearInt + '</dt><dd class="jb-mono">' + fmt.int(geo.greatCircleKm(pos, snap.north)) + ' km</dd></div>' +
          '<div><dt>Approx. declination</dt><dd class="jb-mono">' + fmt.bearing(decl) + '</dd></div></dl>';
      }
      this.el.innerHTML =
        '<div class="ea-info-head" style="--c: var(' + place.tone + ')"><span class="ea-place-ic"><i class="fa-solid ' + place.icon + '" aria-hidden="true"></i></span><strong data-info-title>' + esc(place.name) + '</strong></div>' +
        '<p class="ea-fact">' + esc(place.desc) + '</p>' + live;
      if (changed && !(opts && opts.quiet)) replay(this.el, 'jb-anim-rise');
    }
  }

  return { InfoCard };
});

/* ---- js/ui/panels/country.js ---- */
/** The chosen country, and layer switches. */
JB.module('pg.earthAxis.parts.PanelsCountry', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');
  const fmt = JB.require('pg.earthAxis.format');
  const geo = JB.require('pg.earthAxis.geo');

  class CountryCard extends Component {
    init() { this.country = null; this.el.hidden = true; }
    render(c, snap) {
      const changed = c !== this.country;
      this.country = c;
      this.el.hidden = !c;
      if (!c) return;
      const body = this.el.querySelector('[data-country]');
      const row = (icon, k, v) => '<div><dt><i class="fa-solid ' + icon + '" aria-hidden="true"></i> ' + k + '</dt><dd>' + v + '</dd></div>';
      body.innerHTML = '<dl class="ea-kv">' +
        row('fa-earth-asia', 'Territory', '<b data-country-name>' + esc(c.name) + '</b>') +
        row('fa-fingerprint', 'ISO ID', '<span class="jb-mono" data-country-iso>' + esc(c.iso) + '</span>') +
        (c.continent ? row('fa-map', 'Region', esc(c.subregion ? c.continent + ' · ' + c.subregion : c.continent)) : '') +
        (c.population ? row('fa-people-group', 'Population', '<span class="jb-mono">' + fmt.int(c.population) + '</span>') : '') +
        row('fa-location-crosshairs', 'Label point', '<span class="jb-mono">' + fmt.latLng(c.center) + '</span>') +
        (snap ? row('fa-compass', 'To magnetic N, ' + snap.yearInt, '<span class="jb-mono">' + fmt.int(geo.greatCircleKm(c.center, snap.north)) + ' km</span>') : '') +
        '</dl>';
      if (changed) replay(this.el, 'jb-anim-rise');
    }
  }

  class LayerSwitches extends Component {
    init() {
      this.inputs = {};
      this.el.querySelectorAll('input[data-layer]').forEach((i) => { this.inputs[i.dataset.layer] = i; });
      this.listen(this.el, 'change', 'input[data-layer]', (e, i) => this.emit('toggle', { name: i.dataset.layer, on: i.checked }));
    }
    set(name, on) { const i = this.inputs[name]; if (i) i.checked = !!on; }
    get(name) { const i = this.inputs[name]; return !!(i && i.checked); }
  }

  return { CountryCard, LayerSwitches };
});

/* ---- js/ui/panels.js ---- */
/**
 * Earth Axis Explorer: side-panel views.
 *   PlaceList     the poles & places buttons (emits 'select'(id))
 *   InfoCard      "Geographic Extremes": description + live numbers for the selection
 *   CountryCard   "Territory Insight" for a clicked or searched country
 *   LayerSwitches globe layer toggles (emits 'toggle'({ name, on }))
 */
JB.module('pg.earthAxis.panels', (JB) => {
  const { PlaceList } = JB.require('pg.earthAxis.parts.PanelsPlaces');
  const { InfoCard } = JB.require('pg.earthAxis.parts.PanelsInfo');
  const { CountryCard, LayerSwitches } = JB.require('pg.earthAxis.parts.PanelsCountry');

  return { PlaceList, InfoCard, CountryCard, LayerSwitches };
});

/* ---- js/main/render.js ---- */
/** Drawing the current moment. */
JB.module('pg.earthAxis.main.render', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs, esc } = JB.dom;
  const { places, copy, sun } = E;
  const fmt = E.format;
  Object.assign(app, { schedule, render });

  app.km = (v) => fmt.int(Math.abs(v)) + ' km';

  /* ------------------------------------------------------------ render */
  const selectedPlace = () => places.byId(app.explorer.state.selected);
  function schedule(changed) {
    const flags = { animate: app.fx.animate, pop: app.fx.pop, changed: new Set(changed) };
    app.fx = { animate: false, pop: false };
    if (app.queued) { flags.changed.forEach((c) => app.queued.changed.add(c)); app.queued.animate = app.queued.animate || flags.animate; app.queued.pop = app.queued.pop || flags.pop; }
    else app.queued = flags;
    // discrete user actions answer immediately; continuous updates (camera, playback) coalesce per frame
    if (flags.pop) { const q = app.queued; app.queued = null; render(q); return; }
    if (app.queued === flags) requestAnimationFrame(() => { const q = app.queued; app.queued = null; if (q) render(q); });
  }

  function render(q) {
    const snap = app.explorer.snapshot();
    const o = snap.observer;
    const all = !q || !q.changed.size;
    const time = all || q.changed.has('year') || q.changed.has('day') || q.changed.has('selected');
    const anim = { animate: !!(q && q.animate), pop: !!(q && q.pop) };

    app.readouts.update({ distN: o.distGeoN, speed: o.speedKmh, distMag: o.distMagN, decl: o.declination, daylight: o.daylightHours, noon: o.noonElevation }, anim);
    app.coord.textContent = fmt.hud(o);
    const kind = o.phenomenon, ph = copy.phenomena[kind];
    const badge = qs('[data-phenom-badge]', app.phenom);
    badge.className = 'jb-badge ' + (kind === 'polar-day' ? 'new' : kind === 'polar-night' ? 'accent' : '');
    badge.innerHTML = '<i class="fa-solid ' + ph.icon + '" aria-hidden="true"></i> <span>' + esc(ph.label) + '</span>';
    qs('[data-phenom-text]', app.phenom).textContent = ph.text;
    if (app.phenom.dataset.kind && app.phenom.dataset.kind !== kind) JB.dom.replay(badge, 'ea-pop');
    app.phenom.dataset.kind = kind;
    app.tilt.render(snap);
    if (app.view === 'map') app.map.render(snap, { span: app.span });

    if (time) {
      app.readouts.update({
        yearBadge: snap.yearInt, nPos: fmt.latLng(snap.north), sPos: fmt.latLng(snap.south),
        nOff: snap.north.offsetKm, sOff: snap.south.offsetKm, nSpeed: snap.north.speed, sSpeed: snap.south.speed,
        obliquity: snap.obliquity, subsolar: snap.subsolarLat, polar: snap.circles.polar, dateBadge: snap.date,
      }, anim);
      qs('[data-hud="year"]').textContent = snap.yearInt;
      qs('[data-hud="pole"]').textContent = 'NMP ' + fmt.latLng(snap.north) + ' · ' + fmt.int(snap.north.offsetKm) + ' km off';
      qs('#ea-drift-text').textContent = app.explorer.driftText(copy.cards.drift.template, snap);
      app.placeList.update(snap);
      app.info.render(selectedPlace(), snap, { quiet: !(q && q.changed.has('selected')) });
      if (app.selectedCountry) app.countryCard.render(app.selectedCountry, snap);
      app.spark.mark(snap.year, snap.north.speed);
      app.dayOut.textContent = snap.date;
      if (Number(app.dayRange.value) !== snap.day) app.dayRange.value = snap.day;
      app.dayRange.style.setProperty('--fill', ((snap.day - 1) / 364 * 100).toFixed(2) + '%');
      const preset = sun.nearestPreset(copy.seasons, snap.day, 1);
      app.seasonSeg.set(preset ? preset.id : null, true);
      app.globe.render(snap, { span: app.span, selected: app.explorer.state.selected });
    }
  }
});

/* ---- js/main/places.js ---- */
/** Choosing places and countries. */
JB.module('pg.earthAxis.main.places', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { places, config } = E;
  Object.assign(app, { selectPlace, selectCountry, resetView });

  /* ------------------------------------------------------------ actions */
  const act = app.act = (animate, pop) => { app.fx = { animate, pop }; };

  function selectPlace(id) {
    const place = places.byId(id);
    if (!place) return;
    act(true, true);
    app.explorer.set({ selected: id });
    app.placeList.setSelected(id);
    JB.smallScreen.show(document.getElementById('ea-stage'));
    const pos = app.explorer.placePosition(place);
    if (app.view === 'globe' && app.globeStatus === 'ready') {
      app.globe.flyTo(pos, places.FOCUS_ALTITUDE, config.flyMs);
      app.globe.pulse(pos, app.globe.palette[place.tone]);
    } else {
      const hemi = pos.lat >= 0 ? 'north' : 'south';
      if (app.map.hemi !== hemi) app.setHemisphere(hemi, true);
      act(true, true);
      app.explorer.set({ observer: { lat: pos.lat, lng: pos.lng } });
    }
    JB.toast(place.name, { icon: place.type === 'mag' ? 'fa-magnet' : 'fa-location-crosshairs', duration: 1600 });
  }

  function selectCountry(c, fromSearch) {
    if (!c) return;
    app.selectedCountry = c;
    app.countryCard.render(c, app.explorer.snapshot());
    app.globe.selectCountry(c.feature);
    if (app.view === 'globe' && app.globeStatus === 'ready') app.globe.flyTo(c.center, places.FOCUS_ALTITUDE, fromSearch ? config.searchFlyMs : config.flyMs);
    else { act(true, true); app.explorer.set({ observer: { lat: c.center.lat, lng: c.center.lng } }); }
    JB.toast(c.name + ' · ' + c.iso, { icon: 'fa-earth-asia', duration: 1600 });
  }

  function resetView() {
    app.explorer.set({ selected: null });
    app.placeList.setSelected(null);
    app.selectedCountry = null; app.countryCard.render(null); app.globe.selectCountry(null);
    const H = places.HOME_VIEW;
    if (app.view === 'globe' && app.globeStatus === 'ready') app.globe.flyTo(H, H.altitude, config.flyMs);
    else { if (app.map.hemi !== 'north') app.setHemisphere('north', true); act(true, true); app.explorer.set({ observer: { lat: H.lat, lng: H.lng, altitude: H.altitude } }); }
    JB.toast('View reset to the observation zone', { icon: 'fa-house' });
  }
});

/* ---- js/main/view.js ---- */
/** Globe or map, hemisphere, span and layers. */
JB.module('pg.earthAxis.main.view', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs } = JB.dom;
  const { poles, drift } = E;
  Object.assign(app, { setSpan, setView, setHemisphere, setLayer, stepYear });

  function setSpan(id, quiet) {
    const s = poles.SPANS[id];
    if (!s) return;
    app.span = s;
    app.store.set('span', id);
    app.timeline.setSpan(s.from, s.to);
    app.spark.set(drift.speedSeries(poles.north, s.from, s.to));
    qs('[data-spark-span]').textContent = s.from + ' to ' + s.to;
    app.spanSeg.set(id, true);
    app.schedule(['year']);
    if (!quiet) JB.toast('Timeline: ' + s.label + ' (' + s.model + ')', { icon: 'fa-timeline' });
  }

  function setView(v, quiet) {
    if (v === 'globe' && app.globeStatus === 'failed') { app.viewSeg.set('map', true); if (!quiet) JB.toast('3D globe unavailable here: staying on the polar map', { type: 'error' }); return; }
    app.view = v;
    app.stage.dataset.view = v;
    qs('#ea-map').hidden = v !== 'map';
    app.viewSeg.set(v, true);
    app.globe.setHidden(v === 'map');
    app.store.set('view', v);
    if (v === 'globe') { const p = app.globe.pov(); if (p) app.explorer.set({ observer: p }); }
    app.render(null);
    if (!quiet) JB.toast(v === 'map' ? 'Polar map: click anywhere to move the observation point' : '3D globe', { icon: v === 'map' ? 'fa-compass' : 'fa-globe' });
  }

  function setHemisphere(hm, quiet) {
    app.map.setHemisphere(hm);
    app.hemiSeg.set(hm, true);
    app.store.set('hemi', hm);
    if (!quiet) JB.toast((hm === 'north' ? 'Northern' : 'Southern') + ' polar map', { icon: 'fa-compass' });
  }

  const LAYER_LABEL = app.LAYER_LABEL = { rotate: 'Auto-rotate', atmosphere: 'Atmosphere', borders: 'Country borders', trail: 'Drift trails', circles: 'Tilt circles', labels: 'Labels', graticule: 'Graticule' };
  function setLayer(name, on, fromKey) {
    app.layers[name] = on;
    app.store.set('layers', app.layers);
    app.layerUI.set(name, on);
    app.globe.setLayer(name, on);
    const extra = name === 'rotate' && on && app.reduced ? ' (reduced motion is on)' : '';
    JB.toast(LAYER_LABEL[name] + (on ? ' on' : ' off') + extra, { icon: on ? 'fa-toggle-on' : 'fa-toggle-off', duration: 1400 });
    if (fromKey) JB.dom.replay(qs('#ea-layers input[data-layer="' + name + '"]').closest('label'), 'ea-flash');
  }

  function stepYear(d) { app.timeline.pause(); app.act(true, true); app.timeline.step(d); }
});

/* ---- js/main/globe.js ---- */
/** Starting the globe, or explaining why it cannot start. */
JB.module('pg.earthAxis.main.globe', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs } = JB.dom;
  const { places, config } = E;
  Object.assign(app, { startGlobe });

  function loadCountries() {
    E.loader.json(config.countries, config.loadTimeoutMs).then(({ value }) => {
      const features = (value && value.features) || [];
      app.index = new E.CountryIndex(features);
      app.search.setIndex(app.index);
      // borders are progressive enhancement: build the 177 polygon meshes once the globe is up and the page is idle
      const addBorders = () => { const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600)); idle(() => app.globe.setCountries(features), { timeout: 4000 }); };
      if (app.globeStatus === 'ready') addBorders(); else app.globe.once('ready', addBorders);
    }).catch(() => app.search.setState('error'));
  }

  function fallback(err) {
    app.globeStatus = 'failed';
    app.stage.dataset.state = 'fallback';
    app.loaderEl.hidden = true;
    app.fallbackEl.hidden = false;
    const b = qs('#ea-view [data-value="globe"]');
    b.disabled = true; b.dataset.tip = 'WebGL unavailable';
    app.setView('map', true);
    app.layerUI.el.classList.add('is-off');
    if (err) console.warn('[earth-axis] 3D globe unavailable, using the polar map:', err.message || err);
  }

  function ready() {
    app.globeStatus = 'ready';
    app.stage.dataset.state = 'ready';
    app.loaderEl.hidden = true;
    app.render(null);
    // the original intro: glide to the observation zone
    const H = places.HOME_VIEW;
    setTimeout(() => { if (app.view === 'globe' && !app.explorer.state.selected) app.globe.flyTo(H, H.altitude, config.introFlyMs); }, app.reduced ? 0 : 1000);
  }

  function startGlobe() {
    if (app.forceFallback) { fallback(null); loadCountries(); return; }
    // every mirror has its own timeout in the loader, so a dead CDN ends in the fallback, never a spinner
    app.globe.once('ready', () => { if (app.globeStatus === 'loading') ready(); });
    app.globe.start(JB.theme.get()).then(loadCountries, (err) => { fallback(err); loadCountries(); });
  }
});

/* ---- js/main/state.js ---- */
/** Saved choices and state. */
JB.module('pg.earthAxis.main.state', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs, qsa, esc } = JB.dom;
  const { poles, places, config, copy, drift } = E;

  const reduced = app.reduced = JB.dom.prefersReducedMotion();
  const store = app.store = new JB.core.Store('jb.earth-axis');
  const params = new URLSearchParams(location.search);
  app.forceFallback = params.get('globe') === 'off';

  /* ------------------------------------------------------------ state */
  app.explorer = new E.Explorer({ poles, places, config, year: poles.TO, day: 172 });
  app.span = poles.SPANS[store.get('span', 'modern')] || poles.SPANS.modern;
  const speedOf = app.speedOf = (id) => (config.speeds.find((s) => s.id === id) || config.speeds[1]);
  app.timeline = new drift.Timeline({ from: app.span.from, to: app.span.to, year: poles.TO, speed: speedOf(store.get('speed', '2x')).yps });
  const layers = app.layers = Object.assign({}, E.GlobeView.LAYERS, store.get('layers', {}));
  if (reduced) layers.rotate = false; // prefers-reduced-motion: never start spinning on its own
  app.view = 'globe';
  app.globeStatus = 'loading';
  app.index = null;
  app.selectedCountry = null;
  app.fx = { animate: false, pop: false }; // visual treatment for the next render

  /* ------------------------------------------------------------ elements */
  app.stage = qs('#ea-stage');
  app.space = qs('#ea-space');
  app.coord = qs('#ea-coord');
  app.loaderEl = qs('#ea-loader');
  const fallbackEl = app.fallbackEl = qs('#ea-fallback');
  app.dayRange = qs('#ea-day');
  app.dayOut = qs('#ea-day-out');
  app.phenom = qs('#ea-phenom');

  // static copy
  qsa('[data-copy]').forEach((n) => { const c = copy.cards[n.dataset.copy]; if (c) n.textContent = c.text; });
  qsa('[data-copy-title]').forEach((n) => { const c = copy.cards[n.dataset.copyTitle]; if (c) n.textContent = c.title; });
  qs('[data-fb-title]', fallbackEl).textContent = copy.fallback.title;
  qs('[data-fb-text]', fallbackEl).textContent = copy.fallback.text;

  // generated segmented controls
  qs('#ea-speed').innerHTML = config.speeds.map((s) => '<button type="button" data-value="' + s.id + '" aria-pressed="false" aria-label="Playback speed ' + s.label + ' (' + s.yps + ' years per second)">' + s.label + '</button>').join('');
  qs('#ea-season').innerHTML = copy.seasons.map((s) => '<button type="button" data-value="' + s.id + '" aria-pressed="false" aria-label="' + esc(s.label) + '"><b>' + esc(s.short) + '</b><small>' + esc(s.label.split(' ')[1]) + '</small></button>').join('');
});

/* ---- js/main/views.js ---- */
/** Views and controls. */
JB.module('pg.earthAxis.main.views', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs } = JB.dom;
  const { poles, places, config, copy } = E;
  const fmt = E.format;
  const { Seg, Readouts, Sparkline } = E.controls;

  /* ------------------------------------------------------------ views */
  app.globe = new E.GlobeView(qs('#globe-viz'), { config, places, poles, reduced: app.reduced, layers: app.layers, paletteFrom: app.space }).mount();
  app.map = new E.PolarMap(qs('#ea-map'), { poles, places }).mount();
  app.tilt = new E.TiltDiagram(qs('#ea-tilt')).mount();
  app.tbar = new E.TimelineBar(qs('#ea-timeline'), { timeline: app.timeline, milestones: copy.milestones }).mount();
  app.search = new E.TerritorySearch(qs('#ea-search')).mount();
  app.placeList = new E.panels.PlaceList(qs('#ea-places'), { places }).mount();
  app.info = new E.panels.InfoCard(qs('#ea-info'), { places, prompt: copy.selectPrompt }).mount();
  app.countryCard = new E.panels.CountryCard(qs('#country-intel')).mount();
  const layerUI = app.layerUI = new E.panels.LayerSwitches(qs('#ea-layers')).mount();
  Object.keys(app.layers).forEach((k) => layerUI.set(k, app.layers[k]));
  app.spark = new Sparkline(qs('#ea-spark')).mount();

  app.viewSeg = new Seg(qs('#ea-view')).mount();
  app.hemiSeg = new Seg(qs('#ea-hemi')).mount();
  const spanSeg = app.spanSeg = new Seg(qs('#ea-span')).mount();
  const speedSeg = app.speedSeg = new Seg(qs('#ea-speed')).mount();
  app.seasonSeg = new Seg(qs('#ea-season')).mount();
  spanSeg.set(app.span.id, true);
  speedSeg.set(app.speedOf(app.store.get('speed', '2x')).id, true);
  app.readouts = new Readouts(qs('.ea-workspace'), {
    reduced: app.reduced,
    formats: {
      distN: app.km, distMag: app.km, nOff: app.km, sOff: app.km,
      speed: (v) => fmt.int(v) + ' km/h',
      decl: (v) => fmt.bearing(v),
      daylight: (v) => fmt.hours(v),
      noon: (v) => fmt.fixed(v, 1) + '°',
      yearBadge: (v) => String(Math.round(v)),
      nSpeed: (v) => fmt.fixed(v, 1) + ' km/yr', sSpeed: (v) => fmt.fixed(v, 1) + ' km/yr',
      obliquity: (v) => fmt.fixed(v, 3) + '°',
      subsolar: (v) => fmt.lat(v, 1),
      polar: (v) => fmt.fixed(v, 2) + '°',
    },
  }).mount();
  app.queued = null;
});

/* ---- js/main/events.js ---- */
/** Wiring the model, views and controls. */
JB.module('pg.earthAxis.main.events', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs, qsa } = JB.dom;
  const { copy, sun } = E;
  const fmt = E.format;

  app.explorer.on('change', ({ changed }) => app.schedule(changed));

  /* ------------------------------------------------------------ wiring */
  app.timeline.on('change', ({ year }) => { if (!app.timeline.playing) app.act(true, false); app.explorer.set({ year }); });
  let stopTick = null;
  app.timeline.on('play', () => { if (!stopTick) stopTick = JB.core.ticker.add((dt) => app.timeline.tick(dt)); });
  app.timeline.on('pause', () => { if (stopTick) { stopTick(); stopTick = null; } });
  app.timeline.on('end', ({ year }) => {
    const s = app.explorer.snapshot();
    JB.toast('Reached ' + Math.round(year) + ': magnetic north is ' + fmt.int(s.north.offsetKm) + ' km from the geographic pole', { type: 'success', duration: 3200 });
  });
  app.tbar.on('milestone', (m) => { if (m) JB.toast(m.label, { icon: 'fa-flag', duration: 3200 }); });

  app.placeList.on('select', app.selectPlace);
  app.search.on('pick', (c) => app.selectCountry(c, true));
  app.layerUI.on('toggle', ({ name, on }) => app.setLayer(name, on));
  app.viewSeg.on('change', (v) => app.setView(v));
  app.hemiSeg.on('change', (v) => { app.setHemisphere(v); app.render(null); });
  app.spanSeg.on('change', (id) => app.setSpan(id));
  app.speedSeg.on('change', (id) => { const s = app.speedOf(id); app.timeline.setSpeed(s.yps); app.store.set('speed', id); JB.toast('Playback ' + s.label + ' · ' + s.yps + ' years/s', { icon: 'fa-gauge-high', duration: 1400 }); });
  app.seasonSeg.on('change', (id) => { const s = copy.seasons.find((x) => x.id === id); app.act(true, true); app.explorer.set({ day: s.day }); JB.toast(s.label + ' · Sun over ' + fmt.lat(sun.solarDeclinationDeg(s.day, Math.floor(app.explorer.state.year)), 1), { icon: 'fa-sun', duration: 1600 }); });
  app.dayRange.addEventListener('input', () => { app.act(true, false); app.explorer.set({ day: Number(app.dayRange.value) }); });
  qs('#ea-reset').addEventListener('click', app.resetView);
  qsa('[data-zoom]').forEach((b) => b.addEventListener('click', () => app.globe.zoomBy(b.dataset.zoom === 'in' ? 0.7 : 1.4)));
  qs('[data-fb-close]', app.fallbackEl).addEventListener('click', () => { app.fallbackEl.hidden = true; });

  app.map.on('pick', (p) => { app.act(true, true); app.explorer.set({ observer: { lat: p.lat, lng: p.lng } }); JB.toast('Observation point ' + fmt.latLng(p), { icon: 'fa-location-crosshairs', duration: 1400 }); });
  app.globe.on('pov', (p) => { if (app.view === 'globe') app.explorer.set({ observer: p }); });
  app.globe.on('place', app.selectPlace);
  app.globe.on('country', (f) => app.selectCountry(app.index ? app.index.byFeature(f) : E.CountryIndex.normalise(f), false));
  JB.theme.onChange((mode) => app.globe.setTexture(mode));
  // focused sliders / switches keep their native keys (arrows, Home/End, Space)
  app.notOnControl = () => { const a = document.activeElement; return !(a && a.tagName === 'INPUT' && (a.type === 'range' || a.type === 'checkbox')); };
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts. */
JB.module('pg.earthAxis.main.shortcuts', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { places, copy } = E;
  const sc = JB.shortcuts;

  sc.register({ key: 'space', when: app.notOnControl, label: 'Play / pause magnetic drift', run: () => app.timeline.toggle() });
  sc.register({ key: 'arrowright', when: app.notOnControl, label: 'Next year', run: () => app.stepYear(1) });
  sc.register({ key: 'arrowleft', when: app.notOnControl, label: 'Previous year', run: () => app.stepYear(-1) });
  sc.register({ key: 'shift+arrowright', when: app.notOnControl, label: 'Forward 10 years', run: () => app.stepYear(10) });
  sc.register({ key: 'shift+arrowleft', when: app.notOnControl, label: 'Back 10 years', run: () => app.stepYear(-10) });
  sc.register({ key: 'home', when: app.notOnControl, label: 'First year of the span', run: () => { app.timeline.pause(); app.act(true, true); app.timeline.setYear(app.timeline.from); } });
  sc.register({ key: 'end', when: app.notOnControl, label: 'Latest year (2025)', run: () => { app.timeline.pause(); app.act(true, true); app.timeline.setYear(app.timeline.to); } });
  places.list.forEach((p) => sc.register({ key: p.key, label: 'Fly to ' + p.name, run: () => app.selectPlace(p.id) }));
  sc.register({ key: '0', label: 'Reset view', run: app.resetView });
  sc.register({ key: 'v', label: 'Switch 3D globe / polar map', run: () => app.setView(app.view === 'globe' ? 'map' : 'globe') });
  sc.register({ key: 'h', label: 'Polar map: switch hemisphere', run: () => { if (app.view !== 'map') app.setView('map', true); app.setHemisphere(app.map.hemi === 'north' ? 'south' : 'north'); app.render(null); } });
  sc.register({ key: 's', label: 'Next season (equinox / solstice)', run: () => { const i = copy.seasons.findIndex((x) => x.id === app.seasonSeg.value); app.seasonSeg.set(copy.seasons[(i + 1) % copy.seasons.length].id); } });
  sc.register({ key: 'y', label: 'Switch timeline span (1900+ / 1590+)', run: () => app.setSpan(app.span.id === 'modern' ? 'historic' : 'modern') });
  [['r', 'rotate'], ['a', 'atmosphere'], ['b', 'borders'], ['t', 'trail'], ['c', 'circles'], ['l', 'labels'], ['g', 'graticule']].forEach(([k, name]) =>
    sc.register({ key: k, label: 'Toggle ' + app.LAYER_LABEL[name].toLowerCase(), run: () => app.setLayer(name, !app.layers[name], true) }));
  sc.register({ key: ['+', '='], label: 'Zoom in', run: () => app.globe.zoomBy(0.7) });
  sc.register({ key: '-', label: 'Zoom out', run: () => app.globe.zoomBy(1.4) });
  sc.register({ key: '/', label: 'Search territory', run: () => app.search.focus() });
});

/* ---- js/main/start.js ---- */
/** First picture. */
JB.module('pg.earthAxis.main.start', (JB) => (app) => {
  const E = JB.pg.earthAxis;

  /* ------------------------------------------------------------ boot */
  app.setSpan(app.span.id, true);
  app.setHemisphere(app.store.get('hemi', 'north'), true);
  app.setView(app.store.get('view', 'globe') === 'map' ? 'map' : 'globe', true);
  app.render(null);
  // the 1.8 MB library and textures load after the page itself, so first paint and `load` stay fast
  if (document.readyState === 'complete') setTimeout(app.startGlobe, 0);
  else window.addEventListener('load', () => setTimeout(app.startGlobe, 0), { once: true });

  // handle for e2e tests and the console
  E.app = { get pending() { return !!app.queued; }, explorer: app.explorer, timeline: app.timeline, globe: app.globe, map: app.map, readouts: app.readouts, search: app.search, get view() { return app.view; }, get status() { return app.globeStatus; }, get layers() { return app.layers; }, get selectedCountry() { return app.selectedCountry; }, selectPlace: app.selectPlace, selectCountry: app.selectCountry, setView: app.setView, setLayer: app.setLayer, setSpan: app.setSpan, resetView: app.resetView };
});

/* ---- js/main.js ---- */
/**
 * Earth Axis Explorer: composition root.
 * Wires the pure core (Explorer state, drift Timeline) to the views (GlobeView or
 * PolarMap, panels, timeline bar), registers keyboard shortcuts and persists prefs.
 * No science lives here: numbers come from Explorer.snapshot().
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.earthAxis;
  [main.render, main.places, main.view, main.globe, main.state, main.views, main.events, main.shortcuts, main.start].forEach((install) => install(app));
});
