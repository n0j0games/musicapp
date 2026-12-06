import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {Album} from "../models/album";
import {SongInfo} from "../../common/utils/songinfo";
import {RecapComponent} from "../../common/components/recap/recap.component";
import {BehaviorSubject} from "rxjs";
import {Logger} from "../../common/utils/logger";
import {AotyService} from "../services/aoty.service";

@Component({
    selector: 'app-aoty-recap',
    standalone: true,
    imports: [
        RecapComponent
    ],
    templateUrl: './aoty-recap.component.html'
})
export class AotyRecapComponent implements OnInit {

    constructor(private route: ActivatedRoute, private router: Router, private aotyService: AotyService) {
    }

    activeYear: number = 0;
    playTracks!: SongInfo[][];
    albumsOfTheYear$: BehaviorSubject<{
        items: Album[],
        playTracks: SongInfo[][],
        linearGradients: string[],
        maxAlbums: number
    }|null> = new BehaviorSubject<{
        items: Album[],
        playTracks: SongInfo[][],
        linearGradients: string[],
        maxAlbums: number
    }|null>(null)
    allowedYears = ['0', '0000', '2026', '2025', '2024', '2023', '2022'];
    maxAlbumsPerAllowedYear = [100, 100, 30, 50, 50, 35, 35]
    maxAlbums = 25;
    defaultGradient: string = "#252525";
    linearGradients: string[] = [];
    title!: string;

    private logger: Logger = new Logger(this);

    ngOnInit(): void {
        const year = this.route.snapshot.paramMap.get('year');
        if (year === undefined || year === null) {
            this.router.navigate(['**']).then(() => this.logger.error("Undefined year, routed to 404"));
            return;
        }
        this.activeYear = Number(year);
        this.title = 'ALBUMS OF THE YEAR ' + this.activeYear;
        this.maxAlbums = this.maxAlbumsPerAllowedYear[this.allowedYears.indexOf(year)];
        this.logger.debug("Recap: ", this.activeYear, this.title, this.maxAlbums);
        if (!this.allowedYears.includes(this.activeYear.toString())) {
            this.router.navigate(['/aoty', this.activeYear]).then(() => this.logger.warn("Unsupported year, routed to aoty"));
        }

        if (this.activeYear == 0) {
            this.getAllFavs();
        } else {
            this.getAlbumsFromYear();
        }

    }

    private getAlbumsFromYear() {
        this.aotyService.searchAndMapAotyItems({ year: this.activeYear }).subscribe(p => {
           if (p.albums.length == 0) {
               this.router.navigate(['**']).then(() => this.logger.error("Empty year, routed to 404"));
               return;
           }
            const albums = p.albums.slice()
                .filter(aoty => !aoty.type || aoty.type === 'LP' || aoty.type === 'Reissue')
                .sort((a, b) => b.rating - a.rating);
           this.initializePlayTracksAndAoty(albums);
        });
    }

    private getAllFavs() {
        this.aotyService.searchAndMapAotyItems({ rating: [9, 10] }).subscribe(p => {
            if (p.albums.length == 0) {
                this.router.navigate(['**']).then(() => this.logger.error("No data, routed to 404"));
                return;
            }
            const albums = p.albums.slice()
                .sort((a, b) => b.rating - a.rating)
                .splice(0, 100);
            this.initializePlayTracksAndAoty(albums);
        });
    }

    private initializePlayTracksAndAoty(albums: Album[]) {
        this.playTracks = this.aggregateSongs(albums);
        this.albumsOfTheYear$.next({ items : albums, playTracks : this.playTracks, linearGradients: this.linearGradients, maxAlbums: this.maxAlbums });
    }

    private aggregateSongs(albums: Album[]) {
        this.logger.debug(albums, "albums")
        const aggregatedSongs: SongInfo[][] = [];
        for (let album of albums) {
            const aggregatedSongsPerAlbum: SongInfo[] = [];
            if (album.songs == undefined) {
                this.logger.debug(album, "undef songs")
            } else {
                for (let i = 0; i < 1; i++) {
                    if (album.songs[i]) {
                        aggregatedSongsPerAlbum.push({
                            track: album.songs[i].title,
                            url: album.songs[i].preview_url,
                            artist: album.artist
                        });
                    }
                }
            }
            this.linearGradients.push(album.color != null ? this.patchColor(album.color) : this.defaultGradient)
            aggregatedSongs.push(aggregatedSongsPerAlbum);
        }
        return aggregatedSongs;
    }

    private patchColor(color: string): string {
        const foo = color.length > 0 && color[0] === '#' ? color : '#' + color;
        console.log(foo);
        return foo;
    }

    protected readonly Math = Math;
}
