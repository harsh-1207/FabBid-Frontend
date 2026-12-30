import { Injectable, NgZone, inject } from "@angular/core";
import { Client, IMessage } from "@stomp/stompjs";
import { AuctionService } from "./auction.service";
import { environment } from "../../environments/environment";
import {
  AuctionEvent,
  BidAcknowledgement,
  BidRequest,
} from "../models/auction";
export type ConnectionState = "connecting" | "connected" | "disconnected";
export interface AuctionCallbacks {
  onConnection: (state: ConnectionState) => void;
  onEvent: (data: AuctionEvent) => void;
  onAck: (data: BidAcknowledgement) => void;
  onError: (message: string) => void;
}
@Injectable()
export class LiveAuctionService {
  private api = inject(AuctionService);
  private zone = inject(NgZone);
  private client?: Client;
  connected() {
    return !!this.client?.connected;
  }
  start(id: string, callbacks: AuctionCallbacks) {
    this.stop();
    const run = (fn: () => void) => this.zone.run(fn);
    const client = new Client({
      reconnectDelay: 4000,
      heartbeatIncoming: 0,
      heartbeatOutgoing: 0,
      connectionTimeout: 8000,
      beforeConnect: async () => {
        run(() => callbacks.onConnection("connecting"));
        try {
          const response = await this.api.ticket();
          const url = new URL(environment.webSocketPath, location.origin);
          url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
          url.searchParams.set("ticket", response.ticket);
          client.brokerURL = url.toString();
        } catch (e) {
          run(() => {
            callbacks.onConnection("disconnected");
            callbacks.onError(
              "Live connection unavailable. REST updates remain active.",
            );
          });
          void client.deactivate();
        }
      },
      onConnect: () => {
        if (this.client !== client) return;
        run(() => callbacks.onConnection("connected"));
        client.subscribe("/topic/auctions/" + id + "/updates", (message) =>
          this.parse<AuctionEvent>(message, (v) =>
            run(() => callbacks.onEvent(v)),
          ),
        );
        client.subscribe("/user/queue/auction-acks", (message) =>
          this.parse<BidAcknowledgement>(message, (v) =>
            run(() => callbacks.onAck(v)),
          ),
        );
        client.subscribe("/user/queue/auction-errors", (message) =>
          run(() => callbacks.onError(message.body || "Bid rejected.")),
        );
      },
      onWebSocketClose: () => {
        if (this.client === client)
          run(() => callbacks.onConnection("disconnected"));
      },
      onStompError: (frame) => {
        if (this.client === client)
          run(() => {
            callbacks.onConnection("disconnected");
            callbacks.onError(
              frame.headers["message"] || "Live connection interrupted.",
            );
          });
      },
      onWebSocketError: () => {
        if (this.client === client)
          run(() => callbacks.onConnection("disconnected"));
      },
    });
    this.client = client;
    client.activate();
  }
  send(id: string, request: BidRequest): boolean {
    if (!this.client?.connected) return false;
    this.client.publish({
      destination: "/app/auctions/" + id + "/bid",
      body: JSON.stringify(request),
      headers: { "content-type": "application/json" },
    });
    return true;
  }
  stop() {
    const client = this.client;
    this.client = undefined;
    if (client) void client.deactivate();
  }
  private parse<T>(message: IMessage, callback: (data: T) => void) {
    try {
      callback(JSON.parse(message.body) as T);
    } catch {
      /* Ignore malformed broker messages. */
    }
  }
}
