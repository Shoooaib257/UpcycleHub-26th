import Article, { contactEmail, EmailLink } from "@/components/Article";

export default function Privacy() {
  return (
    <Article
      title="Privacy"
      intro="What we keep, why, and how to get rid of it."
      sections={[
        ["What we store", "Your name, profile photo, city and bio. Your listings and their photos. The items you save. The messages you send. A count of views per listing, with no record of who looked."],
        ["Photos", "Photos are resized on your device before upload. That also strips hidden data such as the place they were taken."],
        ["Sign-in", "Clerk handles accounts and passwords and stores your email address. We never see your password, and we do not copy your email into our own database."],
        ["Who sees what", "Your profile and listings are public. Messages are visible to you and the person you are writing to. Our hosting and database providers process this data for us so the site can run."],
        ["Cookies", "Clerk sets the cookies needed to keep you signed in. There are no advertising or analytics cookies."],
        ["Deleting your data", "Settings has a button that deletes your account, listings, photos and chats from the live site at once. Copies in database backups expire on our provider's schedule."],
        ...(contactEmail ? [["Questions", <EmailLink />] as [string, React.ReactNode]] : []),
      ]}
    />
  );
}
