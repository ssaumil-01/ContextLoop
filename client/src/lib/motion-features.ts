// Animation features for <LazyMotion> (main.tsx), loaded after the first render to keep them
// out of the initial download. domAnimation covers what the app uses: animate/exit, whileInView.
import { domAnimation } from 'framer-motion';

export default domAnimation;
