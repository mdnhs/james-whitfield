import { CmsPage, cmsMetadata } from "../_cms/cms-page"

export const generateMetadata = () => cmsMetadata("/my-approach")

export default function Page() {
  return <CmsPage path="/my-approach" />
}
