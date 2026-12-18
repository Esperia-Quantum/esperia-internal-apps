import { useEffect, useRef } from 'react';

import { animateHands, HANDS_HEIGHT, HANDS_SRC, HANDS_WIDTH } from './hands-animation';
import styles from './portal.module.scss';

/** The animated hands artwork. Needs an ancestor with `container-type: inline-size` (.loginPage). */
export function HandsHero() {
  const artRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const [art, stage, img, canvas] = [
      artRef.current,
      stageRef.current,
      imgRef.current,
      canvasRef.current,
    ];
    if (!art || !stage || !img || !canvas) return;
    return animateHands({ art, stage, img, canvas, liveClass: styles.live! });
  }, []);

  return (
    <div ref={artRef} aria-hidden className={styles.hero}>
      <div ref={stageRef} className={styles.stage}>
        <picture className={styles.picture}>
          <source srcSet={`${HANDS_SRC}/hands.webp`} type="image/webp" />
          <img
            ref={imgRef}
            className={styles.img}
            src={`${HANDS_SRC}/hands.png`}
            width={HANDS_WIDTH}
            height={HANDS_HEIGHT}
            alt=""
            draggable={false}
            fetchPriority="high"
          />
        </picture>
        <canvas ref={canvasRef} className={styles.canvas} />
      </div>
    </div>
  );
}
