import {Composition} from 'remotion';
import {Trailer} from './Trailer';

export const RemotionRoot = () => {
  return (
    <Composition
      id="Trailer"
      component={Trailer}
      durationInFrames={1320}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{}}
    />
  );
};
