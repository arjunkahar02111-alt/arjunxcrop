import { useEffect, useRef, useState } from 'react';

interface LightRaysProps {
  className?: string;
  raysColor?: [number, number, number];
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec3 u_color;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float rayStrength(vec2 origin, vec2 dir, vec2 coord, float seedA, float seedB, float speed) {
    vec2 toCoord = coord - origin;
    float dist = length(toCoord);
    vec2 norm = normalize(toCoord + vec2(0.0001));
    float cosAngle = dot(norm, dir);

    float angleSpread = pow(max(cosAngle, 0.0), 1.45);
    float angle = atan(norm.x, -norm.y);

    float beam1 = sin(angle * seedA + u_time * speed) * 0.5 + 0.5;
    float beam2 = sin(angle * seedB - u_time * speed * 0.78 + 1.4) * 0.5 + 0.5;
    float shimmer = noise(vec2(angle * 5.2, u_time * 0.28 + dist * 0.7));

    float beams = pow(beam1 * 0.56 + beam2 * 0.44, 2.05) * (0.68 + 0.62 * shimmer);
    float atten = exp(-dist * 1.02);
    float topGlow = exp(-dist * 2.4) * 0.58;

    return beams * angleSpread * atten + topGlow * angleSpread;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);

    vec2 origin = vec2((u_mouse.x - 0.5) * 0.24, 1.14);
    vec2 dir = normalize(vec2((u_mouse.x - 0.5) * 0.34, -1.0));

    float r1 = rayStrength(origin, dir, p, 9.0, 18.5, 0.62);
    float r2 = rayStrength(origin, dir, p, 14.5, 28.0, -0.44);
    float intensity = r1 * 0.72 + r2 * 0.48;

    float vFade = smoothstep(-0.08, 0.9, uv.y);
    intensity *= (0.3 + 0.96 * vFade);

    vec3 coreColor = mix(u_color, vec3(1.0, 0.34, 0.3), clamp(intensity * 0.44, 0.0, 0.5));
    vec3 col = coreColor * intensity * 0.96;

    // Breathing bottom crimson ambient glow
    float pulse = 0.85 + 0.15 * sin(u_time * 0.9);
    float floorDist = length(vec2((uv.x - 0.5) * 0.9, uv.y * 1.65));
    col += vec3(0.55, 0.02, 0.02) * exp(-floorDist * 2.5) * 0.22 * pulse;

    gl_FragColor = vec4(col, clamp(intensity * 0.98, 0.0, 1.0));
  }
`;

export function LightRays({
  className = '',
  raysColor = [0.98, 0.05, 0.08],
}: LightRaysProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      powerPreference: 'default',
    });
    if (!gl) {
      setWebglReady(false);
      return;
    }

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setWebglReady(false);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglReady(false);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglReady(false);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const mouseLoc = gl.getUniformLocation(program, 'u_mouse');
    const colorLoc = gl.getUniformLocation(program, 'u_color');

    gl.uniform3f(colorLoc, raysColor[0], raysColor[1], raysColor[2]);

    const targetMouse = { x: 0.5, y: 0.2 };
    const currentMouse = { x: 0.5, y: 0.2 };

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const scale = 0.78 * dpr;
      canvas.width = Math.max(1, Math.floor(window.innerWidth * scale));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resLoc, canvas.width, canvas.height);
    };

    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = e.clientX / Math.max(window.innerWidth, 1);
      targetMouse.y = e.clientY / Math.max(window.innerHeight, 1);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = (now - start) * 0.001;
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.075;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.075;

      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(mouseLoc, currentMouse.x, currentMouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [raysColor[0], raysColor[1], raysColor[2]]);

  return (
    <div
      className={`light-rays-container pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {!webglReady && (
        <div
          className="absolute inset-0 opacity-80"
          style={{
            background:
              'conic-gradient(from 180deg at 50% -18%, rgba(220,38,38,0) 115deg, rgba(220,38,38,0.24) 145deg, rgba(239,68,68,0.08) 160deg, rgba(239,68,68,0.34) 180deg, rgba(239,68,68,0.09) 202deg, rgba(220,38,38,0.26) 218deg, rgba(220,38,38,0) 248deg)',
            filter: 'blur(32px)',
          }}
        />
      )}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-100" />
    </div>
  );
}
