type WelcomeCardProps = {
  name: string;
};

export default function WelcomeCard({
  name,
}: WelcomeCardProps) {
  return (
    <div>
      <h2>欢迎回来，{name}</h2>
      <p>欢迎使用英语教学平台</p>
    </div>
  );
}