import { safeDecodeURIComponent } from "@/lib/repos";
import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  createRepoOgImageResponse,
} from "@/lib/repoOg";
import { findRepoByOwnerName } from "@/lib/serverRepos";

export const alt = "Open-source repository on Githunt";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default async function Image({ params }) {
  const { owner, name } = await params;
  const decodedOwner = safeDecodeURIComponent(owner);
  const decodedName = safeDecodeURIComponent(name);
  const repo = await findRepoByOwnerName(decodedOwner, decodedName);

  return createRepoOgImageResponse({
    owner: decodedOwner,
    name: decodedName,
    repo,
  });
}
