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
  const decodedOwner = decodeURIComponent(owner);
  const decodedName = decodeURIComponent(name);
  const repo = await findRepoByOwnerName(decodedOwner, decodedName);

  return createRepoOgImageResponse({
    owner: decodedOwner,
    name: decodedName,
    repo,
  });
}
