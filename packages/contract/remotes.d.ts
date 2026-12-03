// The only typings of remote modules: one declaration per exposed module
// (architecture section 3), with prop types from @funglr/contract (exposed.ts).
// Every package's tsconfig.json includes this file.

declare module 'funglr_welcome/HomePage' {
  import type { PageProps } from '@funglr/contract';

  const HomePage: (props: PageProps) => JSX.Element;
  export default HomePage;
}

declare module 'funglr_welcome/AboutPage' {
  import type { PageProps } from '@funglr/contract';

  const AboutPage: (props: PageProps) => JSX.Element;
  export default AboutPage;
}

declare module 'funglr_welcome/ContactPage' {
  import type { PageProps } from '@funglr/contract';

  const ContactPage: (props: PageProps) => JSX.Element;
  export default ContactPage;
}

declare module 'funglr_welcome/SignupPage' {
  import type { PageProps } from '@funglr/contract';

  const SignupPage: (props: PageProps) => JSX.Element;
  export default SignupPage;
}

declare module 'funglr_welcome/LoginPage' {
  import type { PageProps } from '@funglr/contract';

  const LoginPage: (props: PageProps) => JSX.Element;
  export default LoginPage;
}

declare module 'funglr_welcome/LogOutButton' {
  import type { LogOutButtonProps } from '@funglr/contract';

  const LogOutButton: (props: LogOutButtonProps) => JSX.Element;
  export default LogOutButton;
}

declare module 'funglr_compose/ComposeBar' {
  import type { ComposeBarProps } from '@funglr/contract';

  const ComposeBar: (props: ComposeBarProps) => JSX.Element;
  export default ComposeBar;
}

declare module 'funglr_compose/ComposePage' {
  import type { ComposePageProps } from '@funglr/contract';

  const ComposePage: (props: ComposePageProps) => JSX.Element;
  export default ComposePage;
}

declare module 'funglr_posts/PostCard' {
  import type { PostCardProps } from '@funglr/contract';

  const PostCard: (props: PostCardProps) => JSX.Element;
  export default PostCard;
}

declare module 'funglr_posts/PostList' {
  import type { PostListProps } from '@funglr/contract';

  const PostList: (props: PostListProps) => JSX.Element;
  export default PostList;
}

declare module 'funglr_posts/PostPage' {
  import type { PageProps } from '@funglr/contract';

  const PostPage: (props: PageProps) => JSX.Element;
  export default PostPage;
}

declare module 'funglr_comments/CommentThread' {
  import type { CommentThreadProps } from '@funglr/contract';

  const CommentThread: (props: CommentThreadProps) => JSX.Element;
  export default CommentThread;
}

declare module 'funglr_people/ProfilePage' {
  import type { PageProps } from '@funglr/contract';

  const ProfilePage: (props: PageProps) => JSX.Element;
  export default ProfilePage;
}

declare module 'funglr_people/PeoplePage' {
  import type { PageProps } from '@funglr/contract';

  const PeoplePage: (props: PageProps) => JSX.Element;
  export default PeoplePage;
}

declare module 'funglr_feed/DashboardPage' {
  import type { PageProps } from '@funglr/contract';

  const DashboardPage: (props: PageProps) => JSX.Element;
  export default DashboardPage;
}
