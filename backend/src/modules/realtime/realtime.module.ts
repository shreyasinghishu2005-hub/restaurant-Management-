import { Global, Module } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/ws',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket) {
    const branchId = client.handshake.query?.branchId as string | undefined;
    const restaurantId = client.handshake.query?.restaurantId as string | undefined;
    if (restaurantId) client.join(`rest:${restaurantId}`);
    if (branchId) client.join(`branch:${branchId}`);
  }

  handleDisconnect(_client: Socket) {}

  @SubscribeMessage('join_branch')
  handleJoinBranch(client: Socket, payload: { restaurantId?: string; branchId?: string }) {
    if (payload?.restaurantId) client.join(`rest:${payload.restaurantId}`);
    if (payload?.branchId) client.join(`branch:${payload.branchId}`);
    return { joined: true };
  }

  emitBranchEvent(restaurantId: string, branchId: string | null | undefined, event: string, data: any) {
    if (!this.server) return;
    if (branchId) {
      this.server.to(`branch:${branchId}`).emit(event, data);
    }
    this.server.to(`rest:${restaurantId}`).emit(event, data);
    this.server.emit(event, data);
  }
}

@Global()
@Module({
  providers: [RealtimeGateway],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}
