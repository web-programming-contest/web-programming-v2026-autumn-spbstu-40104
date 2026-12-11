export class Game {
  constructor(title, platforms, releaseData) {
    this.title = title;
    this.platforms = platforms;
    this.releaseData = releaseData;
  }

  addPlatform(platform) {
    this.platforms.push(platform);
  }

  removePlatform(platform) {
    this.platforms = this.platforms.filter((item) => item !== platform);
  }

  get platformCount() {
    return this.platforms.length;
  }
}
